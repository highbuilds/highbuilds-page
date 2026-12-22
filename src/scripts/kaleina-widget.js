/* ============================================
     Chat — Kaleina, HighBuilds' AI assistant
     The face bottom right opens the chat right there, in a panel, as on the
     old highbuilds.com (ported from its src/js/chat.js). Only where
     BaseLayout puts the mount (#kaleinaChat): not on the home page (its chat
     is the phone in Preguntas frecuentes), /faq (the chat itself) or
     /nosotros. Any [data-chat-open] opens the chat.
     With data-teaser on the mount (/highbos, /highpos, /servicios) Kaleina
     says "¡Hola!" as soon as she shows, on every visit, until the visitor
     scrolls past the first section or points at (or taps) the message or the
     face. On reaching the page's last section, right before Contáctanos, she
     says "¿Tienes dudas? Pregúntame", which stays until the pointer touches
     the message or the face (or the chat opens).
     Replies come from the Worker at /api/chat as server-sent events:
       txt   → text for the current bubble (typed in as it arrives)
       corte → close the bubble, show "typing" a moment, start a new one
       card  → action card: whatsapp | agenda | cotizar | proyectos
       sug   → suggested replies (chips)
       error → friendly error bubble (the Worker adds a WhatsApp card)
     The conversation lives in sessionStorage so it follows the visitor
     across pages; same keys as src/lib/kaleina.ts, so the FAQ phone and /faq
     show the same conversation.
     ============================================ */
  const kaleinaMount = document.getElementById('kaleinaChat');
  if(kaleinaMount && !document.getElementById('chatPanel')){
    const CHAT_COPY = {
      es: {
        open: 'Abrir el chat con Kaleina',
        hello: '¡Hola!',
        teaser: '¿Tienes dudas? Pregúntame',
        teaserClose: 'Cerrar aviso',
        status: 'Asistente IA de HighBuilds',
        reset: 'Empezar una conversación nueva',
        close: 'Cerrar chat',
        sugsLabel: 'Respuestas sugeridas',
        placeholder: 'Escríbele a Kaleina…',
        listening: 'Te escucho…',
        inputLabel: 'Mensaje para Kaleina',
        voice: 'Dictar por voz',
        send: 'Enviar mensaje',
        disclaimer: 'Kaleina es una IA y puede equivocarse. Lo importante, confírmalo con el equipo.',
        greeting: 'Hola, soy Kaleina, la asistente de HighBuilds. Cuéntame qué quieres construir o resolver y te oriento; si hace falta, te paso con el equipo.',
        sugs: ['Quiero conocer HighBOS', 'Necesito una página web', '¿Cuánto cuesta un proyecto?'],
        typing: 'Kaleina está escribiendo',
        fbUp: 'Esta respuesta me sirvió',
        fbDown: 'Esta respuesta no me sirvió',
        fbThanks: 'Gracias, lo tendremos en cuenta',
        cards: {
          wa: ['Seguir por WhatsApp', 'Te responde una persona del equipo'],
          agenda: ['Agendar una llamada', 'Elige el horario que te sirva'],
          quote: ['Pedir cotización', 'Tres preguntas rápidas'],
          projects: ['Ver proyectos', 'Trabajos reales del equipo']
        },
        waMsg: 'Hola HighBuilds, vengo del chat con Kaleina en la web. Esto es lo que les quiero consultar:',
        errNetwork: 'Perdí la conexión y no pude responder. Inténtalo en un momento o escríbele al equipo por WhatsApp.',
        voiceErr: {
          denied: 'El micrófono está bloqueado para este sitio. Actívalo en los permisos del navegador y vuelve a intentarlo.',
          silence: 'No te escuché. Prueba otra vez un poco más cerca.',
          mic: 'No encuentro ningún micrófono conectado.',
          generic: 'No pude activar el dictado. Escríbeme, que te leo igual.'
        }
      },
      en: {
        open: 'Open the chat with Kaleina',
        hello: 'Hi!',
        teaser: 'Any questions? Ask me',
        teaserClose: 'Dismiss',
        status: 'HighBuilds AI assistant',
        reset: 'Start a new conversation',
        close: 'Close chat',
        sugsLabel: 'Suggested replies',
        placeholder: 'Message Kaleina…',
        listening: 'Listening…',
        inputLabel: 'Message for Kaleina',
        voice: 'Dictate',
        send: 'Send message',
        disclaimer: 'Kaleina is an AI and can make mistakes. Confirm anything important with the team.',
        greeting: 'Hi, I\'m Kaleina, HighBuilds\' assistant. Tell me what you want to build or solve and I\'ll point you in the right direction; if needed, I\'ll connect you with the team.',
        sugs: ['I need a website', 'How much is a project?', 'I want to automate something'],
        typing: 'Kaleina is typing',
        fbUp: 'This reply helped',
        fbDown: 'This reply didn\'t help',
        fbThanks: 'Thanks, noted',
        cards: {
          wa: ['Continue on WhatsApp', 'A person from the team replies'],
          agenda: ['Book a call', 'Pick a time that works for you'],
          quote: ['Request a quote', 'Three quick questions'],
          projects: ['See projects', 'Real work by the team']
        },
        waMsg: 'Hi HighBuilds, I\'m coming from the chat with Kaleina on your site. Here\'s what I\'d like to ask:',
        errNetwork: 'I lost the connection and couldn\'t answer. Try again in a moment or message the team on WhatsApp.',
        voiceErr: {
          denied: 'The microphone is blocked for this site. Allow it in your browser settings and try again.',
          silence: 'I didn\'t hear anything. Try again a bit closer.',
          mic: 'I can\'t find a microphone.',
          generic: 'Dictation didn\'t start. Type instead, I\'m reading.'
        }
      }
    };
    // read on use: the home's i18n.js may set <html lang> after load
    const chatLang = () => document.documentElement.lang === 'en' ? 'en' : 'es';
    const copy = () => CHAT_COPY[chatLang()];
    const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const xIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>';

    /* ---------- DOM ---------- */
    let chatLauncher = document.getElementById('faceFloat');
    const ownLauncher = !chatLauncher;
    if(ownLauncher){
      chatLauncher = document.createElement('button');
      chatLauncher.className = 'face-float';
      chatLauncher.id = 'faceFloat';
      chatLauncher.innerHTML = '<span class="chat-kaleina face-float-img" aria-hidden="true"></span><span class="face-float-dot" aria-hidden="true"></span>';
      document.body.appendChild(chatLauncher);
    }
    chatLauncher.type = 'button';
    chatLauncher.setAttribute('aria-controls', 'chatPanel');
    chatLauncher.setAttribute('aria-expanded', 'false');
    chatLauncher.setAttribute('aria-label', copy().open);

    const chatTeaser = document.createElement('div');
    chatTeaser.className = 'chat-teaser';
    chatTeaser.innerHTML = `<button type="button" class="chat-teaser-text" data-chat-open>${esc(copy().hello)}</button>`;

    const chatPanel = document.createElement('section');
    chatPanel.className = 'chat';
    chatPanel.id = 'chatPanel';
    chatPanel.setAttribute('role', 'dialog');
    chatPanel.setAttribute('aria-labelledby', 'chatTitle');
    chatPanel.innerHTML = `
      <header class="chat-head">
        <span class="chat-avatar chat-kaleina" aria-hidden="true"></span>
        <span class="chat-head-info">
          <strong id="chatTitle">Kaleina</strong>
          <span class="chat-status"><span class="chat-live" aria-hidden="true"></span><span>${esc(copy().status)}</span></span>
        </span>
        <button class="chat-icon" data-chat="reset" type="button" aria-label="${esc(copy().reset)}" hidden>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 11-2.6-5.9M20 4v4.5h-4.5"/></svg>
        </button>
        <button class="chat-icon" data-chat="close" type="button" aria-label="${esc(copy().close)}">${xIcon}</button>
      </header>
      <div class="chat-log" data-chat="log" role="log" aria-live="polite"></div>
      <div class="chat-sugs" data-chat="sugs" role="group" aria-label="${esc(copy().sugsLabel)}"></div>
      <p class="chat-notice" data-chat="notice" role="status" hidden></p>
      <form class="chat-form" data-chat="form">
        <textarea data-chat="input" rows="1" maxlength="1000" enterkeyhint="send" placeholder="${esc(copy().placeholder)}" aria-label="${esc(copy().inputLabel)}"></textarea>
        <button type="button" class="chat-voice" data-chat="voice" aria-pressed="false" aria-label="${esc(copy().voice)}" hidden>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0013 0M12 18v3"/></svg>
        </button>
        <button type="submit" class="chat-send" data-chat="send" aria-label="${esc(copy().send)}" disabled>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>
        </button>
      </form>
      <p class="chat-foot">${esc(copy().disclaimer)}</p>`;
    document.body.append(chatTeaser, chatPanel);

    const part = (name) => chatPanel.querySelector(`[data-chat="${name}"]`);
    const chatLog = part('log');
    const chatSugs = part('sugs');
    const chatForm = part('form');
    const chatInput = part('input');
    const chatSend = part('send');
    const chatVoice = part('voice');
    const chatReset = part('reset');
    const chatNotice = part('notice');

    const CHAT_API = '/api/chat';
    const CHAT_WA = 'https://wa.me/573508475497';
    const CHAT_CAL = 'highbuilds/agenda';
    const CHAT_STORE = 'hb-kaleina', CHAT_SID = 'hb-kaleina-sid';
    const chatReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const chatMobile = window.matchMedia('(max-width: 720px)');

    class ChatError extends Error {}
    const chatWait = (ms) => new Promise(r => setTimeout(r, chatReduce.matches ? 0 : ms));
    const store = {
      get(k, fallback){ try{ const v = sessionStorage.getItem(k); return v === null ? fallback : JSON.parse(v); }catch(e){ return fallback; } },
      set(k, v){ try{ sessionStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
    };

    // items: { role: 'user'|'bot', text, error?, fb? } | { role: 'card', card, sys? }
    let items = store.get(CHAT_STORE, []);
    if(!Array.isArray(items)) items = [];
    let chatOpen = false, chatBusy = false, rendered = false;
    let sugs = [];

    const sessionId = () => {
      let id = store.get(CHAT_SID, '');
      if(!id){
        id = (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
        store.set(CHAT_SID, id);
      }
      return id;
    };
    const save = () => store.set(CHAT_STORE, items.slice(-60));

    /* ---------- icons ---------- */
    const svg = (d, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${extra}>${d}</svg>`;
    const ICONS = {
      go: svg('<path d="M5 12h14M13 6l6 6-6 6"/>'),
      wa: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2zm0 18.2a8.2 8.2 0 01-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1112 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 01-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 00-.7.3 3 3 0 00-.9 2.2 5.2 5.2 0 001.1 2.7 11.8 11.8 0 004.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 001.8-1.2 2.2 2.2 0 00.1-1.2c0-.1-.2-.2-.5-.3z"/></svg>',
      cal: svg('<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'),
      form: svg('<path d="M8 4h8M9 2.5h6v3H9z"/><rect x="5" y="4" width="14" height="17.5" rx="2"/><path d="M9 11h6M9 15h4"/>'),
      grid: svg('<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>'),
      up: svg('<path d="M7 21V10l4.2-7a2 2 0 013 1.7V9h4.4a2 2 0 012 2.4l-1.5 7A2 2 0 0117.1 20H7zM7 10H4.5A1.5 1.5 0 003 11.5v8A1.5 1.5 0 004.5 21H7"/>'),
      down: svg('<path d="M17 3v11l-4.2 7a2 2 0 01-3-1.7V15H5.4a2 2 0 01-2-2.4l1.5-7A2 2 0 016.9 4H17zM17 14h2.5a1.5 1.5 0 001.5-1.5v-8A1.5 1.5 0 0019.5 3H17"/>')
    };

    /* ---------- text formatting (escaped, then a tiny markdown subset) ---------- */
    const formatText = (text) => esc(text)
      .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*\w])\*([^\s*](?:[^*\n]*[^\s*])?)\*(?![*\w])/g, '$1<em>$2</em>')
      .replace(/https?:\/\/[^\s<]+[^\s<.,;:!?)]/g, u => `<a href="${u}" target="_blank" rel="noopener">${u.replace(/^https?:\/\//, '')}</a>`)
      .replace(/(^|[\s(])(\/(?:blog|nosotros|servicios|highbos|highpos|asesoria|buscador|faq|unetenos|terminos|datos-personales)(?:\/[\w\-/]*)?)(?=$|[\s.,;:!?)])/g, '$1<a href="$2">$2</a>')
      .replace(/(^|[\s(])([\w.+-]+@highbuilds\.com)/g, '$1<a href="mailto:$2">$2</a>')
      .replace(/^[-*] /gm, '• ')
      .replace(/\n/g, '<br>');

    /* ---------- rendering ---------- */
    const scrollDown = () => { chatLog.scrollTop = chatLog.scrollHeight; };

    function rowFor(role, prevRole){
      const row = document.createElement('div');
      row.className = `chat-row is-${role}`;
      if(role !== prevRole) row.classList.add('is-new-group');
      if(role === 'bot'){
        const av = document.createElement('span');
        av.className = 'chat-avatar chat-kaleina';
        av.setAttribute('aria-hidden', 'true');
        row.appendChild(av);
        if(prevRole === 'bot' || prevRole === 'card') row.classList.add('is-cont');
      }
      return row;
    }

    function bubbleEl(item, prevRole){
      const row = rowFor(item.role, prevRole);
      if(item.error) row.classList.add('is-error');
      const b = document.createElement('div');
      b.className = 'chat-bubble';
      b.innerHTML = formatText(item.text);
      row.appendChild(b);
      return row;
    }

    const CARD_DEF = {
      whatsapp: { cls: 'is-wa', icon: 'wa', key: 'wa' },
      agenda:   { icon: 'cal', key: 'agenda' },
      cotizar:  { icon: 'form', key: 'quote' },
      proyectos:{ icon: 'grid', key: 'projects' }
    };
    function cardEl(item){
      const def = CARD_DEF[item.card];
      if(!def) return null;
      const a = document.createElement('a');
      a.className = 'chat-card' + (def.cls ? ' ' + def.cls : '');
      a.innerHTML = `<span class="chat-card-ico">${ICONS[def.icon]}</span>
        <span class="chat-card-txt"><strong>${esc(copy().cards[def.key][0])}</strong><span>${esc(copy().cards[def.key][1])}</span></span>
        ${ICONS.go.replace('<svg', '<svg class="chat-card-go"')}`;
      if(item.card === 'whatsapp'){
        a.href = CHAT_WA; a.target = '_blank'; a.rel = 'noopener';
        // built at click time so it carries the latest messages
        a.addEventListener('click', () => { a.href = whatsappLink(); });
      } else if(item.card === 'agenda'){
        a.href = 'https://cal.com/' + CHAT_CAL; a.target = '_blank'; a.rel = 'noopener';
        a.addEventListener('click', (e) => {
          if(!(window.Cal && Cal.ns && Cal.ns.agenda)) return;
          e.preventDefault();
          if(chatMobile.matches) closeChat(false);
          Cal.ns.agenda('modal', { calLink: CHAT_CAL, config: { layout: 'month_view' } });
        });
      } else if(item.card === 'cotizar'){
        const target = document.getElementById('contacto');
        a.href = target ? '#contacto' : '/#contacto';
        a.addEventListener('click', (e) => {
          if(!target) return;
          e.preventDefault();
          closeChat(false);
          const top = target.getBoundingClientRect().top + window.scrollY - 20;
          window.scrollTo({ top, behavior: chatReduce.matches ? 'auto' : 'smooth' });
        });
      } else {
        a.href = '/nosotros#proyectos-hb';
      }
      return a;
    }

    function whatsappLink(){
      const asked = items.filter(i => i.role === 'user').slice(-3).map(i => '• ' + i.text).join('\n');
      const text = copy().waMsg + (asked ? '\n\n' + asked : '');
      return `${CHAT_WA}?text=${encodeURIComponent(text.slice(0, 900))}`;
    }

    const lastBotIndex = () => {
      for(let i = items.length - 1; i >= 0; i--){
        if(items[i].role === 'user') return -1;
        if(items[i].role === 'bot' && !items[i].error) return i;
      }
      return -1;
    };

    function feedbackEl(index){
      const item = items[index];
      const wrap = document.createElement('div');
      wrap.className = 'chat-fb';
      if(item.fb !== undefined){
        wrap.innerHTML = `<span role="status">${esc(copy().fbThanks)}</span>`;
        return wrap;
      }
      [['up', true], ['down', false]].forEach(([icon, useful]) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.innerHTML = ICONS[icon];
        btn.setAttribute('aria-label', icon === 'up' ? copy().fbUp : copy().fbDown);
        btn.addEventListener('click', () => {
          item.fb = useful; save();
          wrap.replaceWith(feedbackEl(index));
          fetch(CHAT_API + '/feedback', {
            method: 'POST', headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ session: sessionId(), index, useful, reply: item.text })
          }).catch(() => {});
        });
        wrap.appendChild(btn);
      });
      return wrap;
    }

    function renderAll(){
      chatLog.textContent = '';
      chatLog.appendChild(bubbleEl({ role: 'bot', text: copy().greeting }, null));
      let prev = 'bot';
      items.forEach(item => {
        const el = item.role === 'card' ? cardEl(item) : bubbleEl(item, prev);
        if(el) chatLog.appendChild(el);
        prev = item.role;
      });
      const fbAt = chatBusy ? -1 : lastBotIndex();
      if(fbAt > -1) chatLog.appendChild(feedbackEl(fbAt));
      chatReset.hidden = items.length === 0;
      renderSugs(items.length ? sugs : copy().sugs);
      rendered = true;
      scrollDown();
    }

    function renderSugs(list){
      chatSugs.textContent = '';
      if(chatBusy) return;
      list.forEach(text => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = text;
        btn.addEventListener('click', () => sendMessage(text));
        chatSugs.appendChild(btn);
      });
    }

    const prevRole = () => items.length ? items[items.length - 1].role : 'bot';
    function appendItem(item){
      const el = item.role === 'card' ? cardEl(item) : bubbleEl(item, prevRole());
      items.push(item);
      if(el) chatLog.appendChild(el);
      scrollDown();
      return el;
    }

    let typingRow = null;
    function showTyping(){
      if(typingRow) return;
      typingRow = rowFor('bot', prevRole());
      typingRow.innerHTML += `<div class="chat-bubble chat-typing" aria-label="${esc(copy().typing)}"><i></i><i></i><i></i></div>`;
      chatLog.appendChild(typingRow);
      scrollDown();
    }
    function hideTyping(){
      if(typingRow){ typingRow.remove(); typingRow = null; }
    }

    /* ---------- conversation ---------- */
    // what the model sees: bot bubbles and cards of one reply are merged into
    // a single assistant turn, written with the same markers it produces
    function historyForApi(){
      const out = [];
      items.forEach((item, i) => {
        if(item.error) return;
        if(item.role === 'card' && (item.sys || (items[i - 1] && items[i - 1].error))) return;
        const role = item.role === 'user' ? 'user' : 'assistant';
        const text = item.role === 'card' ? `[[${item.card}]]` : item.text;
        const last = out[out.length - 1];
        if(last && last.role === role && role === 'assistant'){
          last.content += (item.role === 'card' ? '\n' : '\n[[corte]]\n') + text;
        } else {
          out.push({ role, content: text });
        }
      });
      return out.slice(-16);
    }

    async function sendMessage(raw){
      const text = raw.trim().slice(0, 1000);
      if(!text || chatBusy) return;
      stopVoice();
      chatNotice.hidden = true;
      hideTeaser();
      chatFb(false);
      appendItem({ role: 'user', text });
      chatInput.value = '';
      autosize();
      chatBusy = true;
      sugs = [];
      renderSugs([]);
      updateSend();
      chatReset.hidden = false;
      showTyping();
      save();

      let current = null;   // { item, bubble } being streamed
      const finish = () => {
        if(!current) return;
        current.bubble.innerHTML = formatText(current.item.text);
        current = null;
      };

      try{
        const res = await fetch(CHAT_API, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            messages: historyForApi(),
            lang: chatLang(),
            page: location.pathname,
            session: sessionId()
          })
        });
        if(!res.ok || !res.body){
          let msg = '';
          try{ msg = (await res.json()).message || ''; }catch(e){}
          throw new ChatError(msg);
        }
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '', done = false;
        while(!done){
          const chunk = await reader.read();
          if(chunk.done) break;
          buffer += decoder.decode(chunk.value, { stream: true });
          const parts = buffer.split('\n\n');
          buffer = parts.pop();
          for(const part of parts){
            const line = part.trim();
            if(!line.startsWith('data:')) continue;
            let ev;
            try{ ev = JSON.parse(line.slice(5)); }catch(e){ continue; }
            if(ev.t === 'txt'){
              hideTyping();
              if(!current){
                const item = { role: 'bot', text: '' };
                const row = appendItem(item);
                current = { item, bubble: row.querySelector('.chat-bubble') };
              }
              current.item.text += ev.v;
              current.bubble.innerHTML = formatText(current.item.text) + '<span class="chat-caret" aria-hidden="true"></span>';
              scrollDown();
            } else if(ev.t === 'corte'){
              finish();
              showTyping();
              await chatWait(380 + Math.random() * 300);
            } else if(ev.t === 'card'){
              finish(); hideTyping();
              appendItem({ role: 'card', card: ev.v });
            } else if(ev.t === 'sug'){
              sugs = ev.v;
            } else if(ev.t === 'error'){
              finish(); hideTyping();
              appendItem({ role: 'bot', text: ev.v, error: true });
            } else if(ev.t === 'fin'){
              done = true;
            }
          }
        }
        if(!items.length || items[items.length - 1].role === 'user') throw new ChatError('');
      }catch(err){
        finish(); hideTyping();
        const msg = err instanceof ChatError && err.message ? err.message : copy().errNetwork;
        appendItem({ role: 'bot', text: msg, error: true });
        appendItem({ role: 'card', card: 'whatsapp', sys: true });
      }finally{
        finish(); hideTyping();
        chatBusy = false;
        save();
        updateSend();
        renderSugs(sugs);
        chatFb(true);
        if(chatOpen && !chatMobile.matches) chatInput.focus({ preventScroll: true });
      }
    }

    // feedback buttons only sit under the latest finished reply
    function chatFb(show){
      chatLog.querySelectorAll('.chat-fb').forEach(el => el.remove());
      if(!show) return;
      const at = lastBotIndex();
      if(at > -1){ chatLog.appendChild(feedbackEl(at)); scrollDown(); }
    }

    /* ---------- open / close morph ----------
       Same idea as the Nosotros bubble becoming the services dock: a copy of
       the launcher (circle + face) lifts off its corner in a small arc and
       stretches into the panel's box; the face shrinks and rides to the
       header avatar. Position and shape run on separate eases (the shape
       starts a bit later), so it first moves as a circle, then opens up.
       Progress is time-based but reversible: closing mid-open just runs
       back from where it is. */
    const MORPH_OPEN_MS = 640, MORPH_CLOSE_MS = 480, LEAVE_MS = 140;
    const morph = document.createElement('div');
    morph.className = 'chat-morph';
    morph.setAttribute('aria-hidden', 'true');
    morph.hidden = true;
    const morphFace = document.createElement('span');
    morphFace.className = 'chat-kaleina chat-morph-face';
    morph.appendChild(morphFace);
    document.body.appendChild(morph);

    const clamp01 = v => v < 0 ? 0 : (v > 1 ? 1 : v);
    const lerp = (a, b, t) => a + (b - a) * t;
    const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    let morphT = 0, morphRaf = 0, leaveTimer = 0, geo = null;
    const canMorph = () => !chatReduce.matches && typeof requestAnimationFrame === 'function';

    // the launcher's layout box, without its show/hide/hover transform
    function launcherBox(){
      const r = chatLauncher.getBoundingClientRect();
      const t = getComputedStyle(chatLauncher).transform;
      const m = t && t !== 'none' && window.DOMMatrixReadOnly ? new DOMMatrixReadOnly(t) : null;
      const w = chatLauncher.offsetWidth, h = chatLauncher.offsetHeight;
      const cx = r.left + r.width / 2 - (m ? m.e : 0);
      const cy = r.top + r.height / 2 - (m ? m.f : 0);
      return { right: cx + w / 2, bottom: cy + h / 2, width: w, height: h };
    }
    function measureMorph(){
      const p = chatPanel.getBoundingClientRect();
      const av = chatPanel.querySelector('.chat-head .chat-avatar').getBoundingClientRect();
      geo = {
        a: launcherBox(),
        b: { right: p.right, bottom: p.bottom, width: p.width, height: p.height },
        radius: parseFloat(getComputedStyle(chatPanel).borderTopLeftRadius) || 0,
        face: { x: av.left - p.left, y: av.top - p.top, size: av.width },
        // chat opened while the launcher isn't on screen: the circle pops out of nothing
        pop: !chatLauncher.classList.contains('is-visible')
      };
    }
    function paintMorph(raw){
      const { a, b, face } = geo;
      const tp = ease(raw);                          // position
      const tm = ease(clamp01((raw - .22) / .78));   // shape
      const lift = Math.sin(Math.PI * tp) * 16;
      // anchored by the bottom-right corner, which both boxes share
      const right = lerp(a.right, b.right, tp);
      const bottom = lerp(a.bottom, b.bottom, tp) - lift;
      const w = lerp(a.width, b.width, tm), h = lerp(a.height, b.height, tm);
      const s = geo.pop ? ease(clamp01(raw / .3)) : 1;
      morph.style.width = w + 'px';
      morph.style.height = h + 'px';
      morph.style.transform = `translate3d(${right - w}px,${bottom - h}px,0) scale(${s})`;
      morph.style.borderRadius = lerp(a.width / 2, geo.radius, tm) + 'px';
      // launcher's white ring + soft shadow → panel's hairline + deep shadow
      const c = lerp(255, 236, tm) | 0;
      morph.style.boxShadow = `0 0 0 ${lerp(3, 1, tm).toFixed(2)}px rgba(${c},${c},${c},${lerp(.92, .09, tm).toFixed(3)}),` +
        `0 ${lerp(14, 30, tm).toFixed(1)}px ${lerp(32, 80, tm).toFixed(1)}px ${lerp(-10, -24, tm).toFixed(1)}px rgba(0,0,0,${lerp(.6, .7, tm).toFixed(3)})`;
      const size = lerp(a.width, face.size, tm);
      morphFace.style.width = morphFace.style.height = size + 'px';
      morphFace.style.transform = `translate3d(${lerp(0, face.x, tm)}px,${lerp(0, face.y, tm)}px,0)`;
      morphFace.style.boxShadow = `0 0 0 2px rgba(27,27,26,${tm.toFixed(3)}), 0 0 0 3px rgba(236,235,230,${(.09 * tm).toFixed(3)})`;
    }
    function runMorph(target, done){
      cancelAnimationFrame(morphRaf);
      const dur = target ? MORPH_OPEN_MS : MORPH_CLOSE_MS;
      let last = performance.now();
      const tick = (now) => {
        const step = Math.max(0, now - last) / dur;
        last = now;
        morphT = target ? Math.min(1, morphT + step) : Math.max(0, morphT - step);
        paintMorph(morphT);
        if(morphT === target){ morphRaf = 0; done(); return; }
        morphRaf = requestAnimationFrame(tick);
      };
      morph.hidden = false;
      paintMorph(morphT);
      morphRaf = requestAnimationFrame(tick);
    }

    function showPanel(){
      morph.hidden = true;
      chatPanel.classList.add('is-open', 'is-forming');
      void chatPanel.offsetWidth; // commit the hidden content state so it transitions in
      chatPanel.classList.remove('is-forming');
      scrollDown();
      if(!chatMobile.matches) chatInput.focus({ preventScroll: true });
    }
    function showLauncher(returnFocus){
      morph.hidden = true;
      // appear exactly where the copy ended, without the launcher's fade-in
      chatLauncher.classList.add('is-swap');
      document.body.classList.remove('chat-open');
      requestAnimationFrame(() => requestAnimationFrame(() => chatLauncher.classList.remove('is-swap')));
      if(returnFocus && chatLauncher.classList.contains('is-visible')) chatLauncher.focus({ preventScroll: true });
    }

    /* ---------- phone keyboard ----------
       The keyboard doesn't shrink 100dvh: iOS pans the page under the fixed
       sheet (header pushed off the top, a gap below) and Android covers the
       composer. While open on a phone the sheet follows the visual viewport
       (--chat-top / --chat-h, chat.css), and the page scroll is put back on
       close in case the browser moved it to reveal the field. */
    const chatVV = window.visualViewport;
    let chatFitRaf = 0, chatScrollY = 0;
    function fitChat(){
      chatFitRaf = 0;
      if(!chatVV || !chatOpen || !chatMobile.matches){
        chatPanel.style.removeProperty('--chat-top');
        chatPanel.style.removeProperty('--chat-h');
        chatPanel.classList.remove('is-kb');
        return;
      }
      // measured before resizing: keep the latest message in view
      const atBottom = chatLog.scrollHeight - chatLog.scrollTop - chatLog.clientHeight < 40;
      chatPanel.style.setProperty('--chat-top', chatVV.offsetTop + 'px');
      chatPanel.style.setProperty('--chat-h', chatVV.height + 'px');
      chatPanel.classList.toggle('is-kb', chatVV.height < window.innerHeight - 120);
      if(atBottom) scrollDown();
    }
    const requestFitChat = () => { if(!chatFitRaf) chatFitRaf = requestAnimationFrame(fitChat); };
    if(chatVV){
      chatVV.addEventListener('resize', requestFitChat);
      chatVV.addEventListener('scroll', requestFitChat);
    }

    function openChat(){
      if(chatOpen) return;
      chatOpen = true;
      if(!rendered) renderAll();
      clearTimeout(leaveTimer);
      chatLauncher.setAttribute('aria-expanded', 'true');
      chatLauncher.classList.add('is-read');
      hideTeaser();
      if(chatMobile.matches){
        chatScrollY = window.scrollY;
        document.documentElement.classList.add('chat-lock');
        fitChat();
      }
      // reopened while the content was fading out: bring it back
      if(chatPanel.classList.contains('is-open')){
        chatPanel.classList.remove('is-leaving');
        return;
      }
      if(!canMorph()){
        document.body.classList.add('chat-open');
        showPanel();
        return;
      }
      if(!morphRaf){ measureMorph(); morphT = 0; }
      document.body.classList.add('chat-open');
      runMorph(1, showPanel);
    }
    function closeChat(returnFocus = true){
      if(!chatOpen) return;
      chatOpen = false;
      stopVoice();
      document.documentElement.classList.remove('chat-lock');
      if(chatMobile.matches){
        chatInput.blur();
        if(Math.abs(window.scrollY - chatScrollY) > 1) window.scrollTo(0, chatScrollY);
      }
      chatLauncher.setAttribute('aria-expanded', 'false');
      if(!canMorph()){
        cancelAnimationFrame(morphRaf); morphRaf = 0;
        chatPanel.classList.remove('is-open', 'is-leaving');
        showLauncher(returnFocus);
        return;
      }
      // closed mid-open: run back from where it is
      if(!chatPanel.classList.contains('is-open')){
        runMorph(0, () => showLauncher(returnFocus));
        return;
      }
      chatPanel.classList.add('is-leaving');
      leaveTimer = setTimeout(() => {
        measureMorph();
        chatPanel.classList.remove('is-open', 'is-leaving');
        morphT = 1;
        runMorph(0, () => showLauncher(returnFocus));
      }, LEAVE_MS);
    }

    chatLauncher.addEventListener('click', () => chatOpen ? closeChat() : openChat());
    document.addEventListener('click', (e) => {
      if(e.target.closest('[data-chat-open]')){ e.preventDefault(); openChat(); }
    });
    part('close').addEventListener('click', () => closeChat());
    document.addEventListener('keydown', (e) => {
      if(e.key === 'Escape' && chatOpen) closeChat();
    });
    chatMobile.addEventListener('change', () => {
      document.documentElement.classList.toggle('chat-lock', chatOpen && chatMobile.matches);
      fitChat();
    });
    chatReset.addEventListener('click', () => {
      if(chatBusy) return;
      items = []; sugs = [];
      try{ sessionStorage.removeItem(CHAT_STORE); sessionStorage.removeItem(CHAT_SID); }catch(e){}
      renderAll();
      chatInput.focus({ preventScroll: true });
    });

    /* ---------- composer ---------- */
    function autosize(){
      chatInput.style.height = 'auto';
      chatInput.style.height = Math.min(chatInput.scrollHeight, 120) + 'px';
    }
    function updateSend(){
      chatSend.disabled = chatBusy || !chatInput.value.trim();
    }
    chatInput.addEventListener('input', () => { autosize(); updateSend(); });
    chatInput.addEventListener('keydown', (e) => {
      if(e.key === 'Enter' && !e.shiftKey && !e.isComposing){
        e.preventDefault();
        sendMessage(chatInput.value);
      }
    });
    chatForm.addEventListener('submit', (e) => {
      e.preventDefault();
      sendMessage(chatInput.value);
    });

    /* ---------- voice dictation (Web Speech API, Chrome/Safari) ---------- */
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    let recognition = null;
    function stopVoice(){ if(recognition) recognition.stop(); }
    if(Recognition){
      chatVoice.hidden = false;
      chatVoice.addEventListener('click', () => {
        if(recognition){ recognition.stop(); return; }
        const rec = new Recognition();
        rec.lang = chatLang() === 'en' ? 'en-US' : 'es-CO';
        rec.interimResults = true;
        rec.continuous = false;
        const base = chatInput.value ? chatInput.value.replace(/\s*$/, ' ') : '';
        rec.onresult = (e) => {
          let said = '';
          for(let i = 0; i < e.results.length; i++) said += e.results[i][0].transcript;
          chatInput.value = base + said;
          autosize(); updateSend();
        };
        rec.onerror = (e) => {
          const code = { 'not-allowed': 'denied', 'service-not-allowed': 'denied', 'no-speech': 'silence', 'audio-capture': 'mic', aborted: '' }[e.error];
          if(code === '') return;
          chatNotice.textContent = copy().voiceErr[code || 'generic'];
          chatNotice.hidden = false;
        };
        rec.onend = () => {
          recognition = null;
          chatVoice.classList.remove('is-listening');
          chatVoice.setAttribute('aria-pressed', 'false');
          chatInput.placeholder = copy().placeholder;
          chatInput.focus({ preventScroll: true });
        };
        try{
          rec.start();
          recognition = rec;
          chatNotice.hidden = true;
          chatVoice.classList.add('is-listening');
          chatVoice.setAttribute('aria-pressed', 'true');
          chatInput.placeholder = copy().listening;
        }catch(e){}
      });
    }

    /* ---------- teaser ---------- */
    // Only where the mount asks for it, on every visit. Two messages:
    // "¡Hola!" as soon as the face is in, gone once the visitor scrolls past
    // the first section, points at the message or the face, or taps either;
    // then "¿Tienes dudas? Pregúntame" once the page's last section (the one
    // right before Contáctanos) comes up, kept until the pointer touches the
    // message or the face, or the chat opens. Each shows once.
    const teaserText = chatTeaser.querySelector('.chat-teaser-text');
    let teaserPhase = kaleinaMount.hasAttribute('data-teaser') ? 'hello' : 'done';
    function hideTeaser(){
      chatTeaser.classList.remove('is-shown');
      if(teaserPhase === 'hello') teaserPhase = 'wait';
      else if(teaserPhase === 'doubts') teaserPhase = 'done';
      if(teaserPhase === 'done') window.removeEventListener('scroll', checkTeaserScroll);
    }
    function showTeaser(text){
      teaserText.textContent = text;
      chatTeaser.classList.add('is-shown');
    }
    const firstSection = document.querySelector('main section');
    const lastSection = (() => {
      const main = document.querySelector('main');
      let el = main && main.lastElementChild;
      while(el && /^(SCRIPT|STYLE|LINK|TEMPLATE|NOSCRIPT)$/.test(el.tagName)) el = el.previousElementSibling;
      return el;
    })();
    function checkTeaserScroll(){
      if(teaserPhase === 'hello' && firstSection && firstSection.getBoundingClientRect().bottom < window.innerHeight * 0.5){
        hideTeaser();
      }
      if(teaserPhase === 'wait' && !chatOpen && lastSection && lastSection.getBoundingClientRect().top < window.innerHeight * 0.6){
        teaserPhase = 'doubts';
        showTeaser(copy().teaser);
      }
    }
    if(teaserPhase !== 'done'){
      chatLauncher.addEventListener('pointerenter', () => { if(chatTeaser.classList.contains('is-shown')) hideTeaser(); });
      chatTeaser.addEventListener('pointerenter', (e) => { if(e.pointerType === 'mouse') hideTeaser(); });
      window.addEventListener('scroll', checkTeaserScroll, { passive: true });
      new MutationObserver(() => {
        if(teaserPhase === 'hello' && !chatOpen && chatLauncher.classList.contains('is-visible')){
          setTimeout(() => { if(teaserPhase === 'hello' && !chatOpen) showTeaser(copy().hello); }, 300);
        }
      }).observe(chatLauncher, { attributes: true, attributeFilter: ['class'] });
    }

    // The face pops in as the page loads: two frames so the hidden state is
    // painted first and the pop animation runs.
    if(ownLauncher) requestAnimationFrame(() => requestAnimationFrame(() => chatLauncher.classList.add('is-visible')));
  }
