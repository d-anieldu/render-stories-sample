/* Shared header, next-project panel and footer, injected on every page. */
(() => {
  const depth = /\/(johannesburg|military-trail|oriole-parkway)\//.test(location.pathname) ? '../' : '';
  const P = [
    { id: 'johannesburg', name: 'Johannesburg', img: 'johannesburg/assets/final_ext.jpg' },
    { id: 'military-trail', name: 'Military Trail', img: 'military-trail/assets/m_s_final.jpg' },
    { id: 'oriole-parkway', name: 'Oriole Parkway', img: 'oriole-parkway/assets/o_l_final.jpg' }];
  const h = document.createElement('header'); h.className = 'sitehead';
  h.innerHTML = `<a class="mark" href="${depth || './'}">Daniel Du<small>Development Analytics</small></a><span class="tag">See it before it is built</span><nav><a href="${depth}#work">Work</a><a href="${depth}#approach">Approach</a><a href="${depth}#about">About</a><a class="pill" href="${depth}#contact">Start a project</a></nav>`;
  document.body.prepend(h);
  let last = 0; addEventListener('scroll', () => { const y = scrollY; h.classList.toggle('solid', y > 40); h.classList.toggle('hide', y > last && y > 400); last = y; }, { passive: true });
  const cur = P.findIndex(p => location.pathname.includes('/' + p.id + '/'));
  if (cur >= 0) {
    const n = P[(cur + 1) % P.length], a = document.createElement('a'); a.className = 'nextproj'; a.href = depth + n.id + '/';
    a.innerHTML = `<img src="${depth + n.img}" alt=""><div><span>Next project</span><b>${n.name} →</b></div>`;
    const f = document.createElement('footer'); f.className = 'sitefoot';
    f.innerHTML = `<div><a class="mark" href="${depth}" style="font-weight:600;font-size:17px;text-decoration:none">Daniel Du</a></div><div class="mono">Imagery and 3D data © Google where shown · Finals finished with an image model · Tenants illustrative · Draft for review</div>`;
    const old = document.querySelector('body > footer'); if (old) old.remove();
    document.body.append(a, f);
  }
})();
