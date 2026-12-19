/* ============================================
     Cookie banner
     Self-contained like chat.js, so every page can inline it: builds its
     own card and takes copy from the table below using <html lang>.
     Two views in one card: the summary (accept all / necessary only / gear)
     and the settings list the gear opens (one checkbox per category, back
     button top-left). Every category starts ticked; the visitor unticks what
     they don't want. We don't set analytics cookies of our own today, so
     every button just dismisses the card — but the choice is saved so that
     if analytics is ever added, that code can check it before loading:
       hb-cookie-pref  "all" | "necessary" | "custom"
       hb-cookie-cats  {"analytics":bool,"functional":bool}
     Link goes to the cookies note in /datos-personales.
     Ported from the old highbuilds.com (src/js/cookie-banner.js), Spanish only.
     ============================================ */
  if(!document.getElementById('cookieBanner')){
    const CB_COPY = {
      es: {
        title: 'Cookies',
        text: 'Utilizamos cookies para mejorar tu experiencia de navegación y analizar el uso del sitio. Puedes aceptar todas, rechazar las opcionales o personalizar tus preferencias.',
        link: 'Más detalles',
        href: '/datos-personales#cookies',
        necessary: 'Solo necesarias',
        all: 'Aceptar todas',
        selected: 'Aceptar seleccionadas',
        settings: 'Configurar cookies',
        back: 'Volver',
        prefsTitle: 'Preferencias de cookies',
        cats: [
          { id: 'necessary',  t: 'Necesarias', d: 'Esenciales para el funcionamiento del sitio. No se pueden desactivar.' },
          { id: 'analytics',  t: 'Analíticas', d: 'Nos ayudan a entender cómo se usa el sitio para mejorarlo.' },
          { id: 'functional', t: 'Funcionales', d: 'Permiten recordar preferencias y personalizar tu experiencia.' }
        ]
      },
      en: {
        title: 'Cookies',
        text: 'We use cookies to improve your browsing experience and analyze how the site is used. You can accept all, reject the optional ones or customize your preferences.',
        link: 'More details',
        href: '/en/terms/#cookies',
        necessary: 'Necessary only',
        all: 'Accept all',
        selected: 'Accept selected',
        settings: 'Cookie settings',
        back: 'Back',
        prefsTitle: 'Cookie preferences',
        cats: [
          { id: 'necessary',  t: 'Necessary', d: 'Essential for the site to work. They can’t be turned off.' },
          { id: 'analytics',  t: 'Analytics', d: 'Help us understand how the site is used so we can improve it.' },
          { id: 'functional', t: 'Functional', d: 'Remember your preferences and personalize your experience.' }
        ]
      }
    };
    const cbLang = () => document.documentElement.lang === 'en' ? 'en' : 'es';
    let cbSeen = false;
    try{ cbSeen = !!localStorage.getItem('hb-cookie-pref'); }catch(e){}
    if(!cbSeen){
      const c = CB_COPY[cbLang()];
      const cbGear = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>';
      const cbBack = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
      const el = document.createElement('div');
      el.id = 'cookieBanner';
      el.className = 'cookie-banner';
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-labelledby', 'cookieBannerTitle');
      el.innerHTML =
        '<div class="cookie-banner-view" data-cb-view="main">' +
          '<p class="cookie-banner-title" id="cookieBannerTitle"><span aria-hidden="true">🍪</span> ' + c.title + '</p>' +
          '<p class="cookie-banner-txt">' + c.text + ' <a href="' + c.href + '">' + c.link + '</a></p>' +
          '<div class="cookie-banner-actions">' +
            '<button type="button" class="cookie-banner-ok" data-cb="all">' + c.all + '</button>' +
            '<button type="button" class="cookie-banner-necessary" data-cb="necessary">' + c.necessary + '</button>' +
            '<button type="button" class="cookie-banner-gear" data-cb="open" aria-label="' + c.settings + '" title="' + c.settings + '">' + cbGear + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="cookie-banner-view" data-cb-view="prefs" hidden>' +
          '<div class="cookie-banner-head">' +
            '<button type="button" class="cookie-banner-back" data-cb="back" aria-label="' + c.back + '" title="' + c.back + '">' + cbBack + '</button>' +
            '<p class="cookie-banner-title">' + c.prefsTitle + '</p>' +
          '</div>' +
          '<ul class="cookie-banner-cats">' +
            c.cats.map(k =>
              '<li><label class="cookie-banner-cat">' +
                '<span><b>' + k.t + '</b><small>' + k.d + '</small></span>' +
                '<input type="checkbox" name="' + k.id + '" checked' + (k.id === 'necessary' ? ' disabled' : '') + '>' +
              '</label></li>'
            ).join('') +
          '</ul>' +
          '<div class="cookie-banner-actions">' +
            '<button type="button" class="cookie-banner-ok" data-cb="all">' + c.all + '</button>' +
            '<button type="button" class="cookie-banner-necessary" data-cb="selected">' + c.selected + '</button>' +
          '</div>' +
        '</div>';
      document.body.appendChild(el);

      const cbMain = el.querySelector('[data-cb-view="main"]');
      const cbPrefs = el.querySelector('[data-cb-view="prefs"]');
      const cbChecked = (name) => !!el.querySelector('input[name="' + name + '"]:checked');

      const dismiss = (pref, cats) => {
        el.classList.remove('is-visible');
        try{
          localStorage.setItem('hb-cookie-pref', pref);
          localStorage.setItem('hb-cookie-cats', JSON.stringify(cats));
        }catch(e){}
        setTimeout(() => { el.remove(); }, 400);
      };
      // Focus follows the swap so keyboard users land inside the new view.
      const show = (view, focusSel) => {
        cbMain.hidden = view !== 'main';
        cbPrefs.hidden = view !== 'prefs';
        const f = el.querySelector(focusSel);
        if(f) f.focus();
      };

      el.addEventListener('click', (e) => {
        const b = e.target.closest('[data-cb]');
        if(!b) return;
        const act = b.dataset.cb;
        if(act === 'all') dismiss('all', { analytics: true, functional: true });
        else if(act === 'necessary') dismiss('necessary', { analytics: false, functional: false });
        else if(act === 'selected') dismiss('custom', { analytics: cbChecked('analytics'), functional: cbChecked('functional') });
        else if(act === 'open') show('prefs', '.cookie-banner-back');
        else if(act === 'back') show('main', '.cookie-banner-gear');
      });
      requestAnimationFrame(() => {
        setTimeout(() => { el.classList.add('is-visible'); }, 500);
      });
    }
  }
