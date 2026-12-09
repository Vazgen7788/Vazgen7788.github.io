{
  const $ = (id) => document.getElementById(id);
  const out = $('out'),
    cmd = $('cmd');
  const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  const KEY = isMac ? '⌘K' : 'Ctrl K';
  const own = (o, k) => Object.hasOwn(o, k);
  const EMAIL = 'vazgen.vardevanyan@gmail.com',
    TG = 'vazgen_vardevanyan';
  /* GA4 events; a no-op when GA is blocked. Never send what visitors type. */
  const track = (name, params) => {
    try {
      if (typeof window.gtag === 'function') window.gtag('event', name, params);
    } catch {
      /* analytics must never break the page */
    }
  };

  /* ---- theme: system by default, a saved choice wins (applied early by the <head> script) ---- */
  const root = document.documentElement;
  const sysDark = matchMedia('(prefers-color-scheme: dark)');
  const BAR = { light: '#f6f8fa', dark: '#0b1015', green: '#010803', amber: '#0a0500' };
  // retro phosphor themes: always dark underneath, plus scanlines and glow (data-retro)
  const RETRO = ['green', 'amber'];
  const ICON = {
    light:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    dark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>',
  };
  const saved = () => root.dataset.theme || null;
  const shown = () => saved() || (sysDark.matches ? 'dark' : 'light');
  const base = () => (RETRO.includes(shown()) ? 'dark' : shown());
  const paintTheme = () => {
    const t = shown(),
      next = base() === 'dark' ? 'light' : 'dark',
      th = $('th');
    th.innerHTML = ICON[next];
    th.setAttribute('aria-label', `Switch to ${next} theme`);
    th.title = `Switch to ${next} theme`;
    for (const m of document.querySelectorAll('meta[name="theme-color"]')) {
      m.content = saved() ? BAR[t] : BAR[m.media.includes('light') ? 'light' : 'dark'];
    }
  };
  const setTheme = (t) => {
    try {
      if (t === 'auto') localStorage.removeItem('theme');
      else localStorage.setItem('theme', t);
    } catch {
      /* storage blocked: the choice lasts for this visit only */
    }
    const was = root.dataset.theme;
    if (t === 'auto') delete root.dataset.theme;
    else root.dataset.theme = t;
    if (RETRO.includes(t)) root.dataset.retro = '';
    else delete root.dataset.retro;
    paintTheme();
    // switching into a retro theme warms the tube up: a short CRT power-on
    const w = document.querySelector('.win');
    if (RETRO.includes(t) && !reduce && w && root.dataset.theme !== was) {
      w.classList.remove('crt-on');
      void w.offsetWidth;
      w.classList.add('crt-on');
      w.addEventListener('animationend', () => w.classList.remove('crt-on'), { once: true });
    }
  };
  sysDark.addEventListener('change', paintTheme);
  $('th').addEventListener('click', () => {
    const t = base() === 'dark' ? 'light' : 'dark';
    setTheme(t);
    track('theme_change', { theme: t, source: 'button' });
  });
  paintTheme();

  /* ---- background: faint code rain behind the terminal ----
     Pauses when the tab is hidden or the hero is off screen; one still frame with reduced motion. */
  {
    const cv = $('bg'),
      ctx = cv.getContext('2d'),
      hero = cv.parentElement;
    const COL = 20,
      LH = 18,
      FONT = "13px 'JetBrains Mono', monospace";
    const POOL = '{}[]()<>;:./*+-=01=>tsmcpagentclaude';
    const pick = () => POOL[Math.floor(Math.random() * POOL.length)];
    let w = 0,
      h = 0,
      cols = [],
      rgb = [],
      head = 0.3,
      onScreen = true,
      raf = 0,
      last = 0;
    // custom properties hold light-dark(), so let the browser resolve each colour to rgb()
    const recolor = () => {
      rgb = ['--mint', '--sky', '--vio'].map((v) => {
        cv.style.color = `var(${v})`;
        return getComputedStyle(cv)
          .color.match(/[\d.]+/g)
          .slice(0, 3)
          .join(',');
      });
      head = RETRO.includes(shown()) ? 0.26 : base() === 'dark' ? 0.3 : 0.22;
      if (!raf) draw();
    };
    // one column: a trail of characters whose head sits at y, falling at v px per frame
    const reset = (c, anywhere) => {
      c.len = 10 + Math.floor(Math.random() * 9);
      c.v = 0.4 + Math.random() * 0.7;
      c.y = anywhere ? Math.random() * (h + c.len * LH) : -Math.random() * h * 0.8;
      c.on = Math.random() < 0.55;
      const r = Math.random();
      c.c = r < 0.125 ? 2 : r < 0.325 ? 1 : 0;
      c.ch = Array.from({ length: c.len }, pick);
    };
    const size = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      w = hero.clientWidth;
      h = hero.clientHeight;
      cv.width = w * dpr;
      cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Array.from({ length: Math.ceil(w / COL) }, (_, i) => {
        const c = { x: i * COL + 4 };
        reset(c, true);
        return c;
      });
      draw();
    };
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.font = FONT;
      for (const c of cols) {
        if (!c.on) continue;
        for (let k = 0; k < c.len; k++) {
          const y = c.y - k * LH;
          if (y < -LH || y > h + LH) continue;
          ctx.fillStyle = `rgba(${rgb[c.c]},${head * (1 - k / c.len)})`;
          ctx.fillText(c.ch[k], c.x, y);
        }
      }
    };
    const step = (t) => {
      raf = requestAnimationFrame(step);
      if (t - last < 33) return; // about 30 fps is plenty for a slow drift
      const f = last ? Math.min((t - last) / 16.7, 4) : 2;
      last = t;
      for (const c of cols) {
        c.y += c.v * f;
        if (c.y - c.len * LH > h) reset(c, false);
        else if (Math.random() < 0.02) c.ch[Math.floor(Math.random() * c.len)] = pick();
      }
      draw();
    };
    const run = () => {
      const go = !reduce && onScreen && !document.hidden && cv.offsetParent !== null;
      if (go && !raf) {
        last = 0;
        raf = requestAnimationFrame(step);
      }
      if (!go && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };
    recolor();
    size();
    document.fonts?.ready.then(() => (draw(), run()));
    let t = 0;
    addEventListener('resize', () => {
      clearTimeout(t);
      t = setTimeout(() => (size(), run()), 150);
    });
    new MutationObserver(recolor).observe(root, { attributeFilter: ['data-theme'] });
    sysDark.addEventListener('change', recolor);
    document.addEventListener('visibilitychange', run);
    new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      run();
    }).observe(hero);
  }

  /* ---- scroll reveal for the reading section (skipped with reduced motion) ---- */
  if (!reduce && 'IntersectionObserver' in window) {
    const items = document.querySelectorAll(
      '.read h2, .read pre, .read .stk, .read .grid > .card, .read .contact',
    );
    document
      .querySelectorAll('.read .grid > .card')
      .forEach((c, i) => c.style.setProperty('--i', i));
    const show = (el) => {
      el.classList.add('seen');
      io.unobserve(el);
    };
    const io = new IntersectionObserver(
      (es) => {
        for (const e of es) if (e.isIntersecting) show(e.target);
        // a fast scroll can jump clean past an element: reveal anything already above the fold
        for (const el of items) if (el.getBoundingClientRect().top < innerHeight) show(el);
      },
      { rootMargin: '0px 0px -8% 0px' },
    );
    items.forEach((el) => io.observe(el));
    root.classList.add('rv');
  }

  /* ---- a dog patrols the strip above the prompt: walk, sit and look at you, walk back ----
     Sprite and its poses live in style.css (.walk .sit .idle .stand .bark). */
  {
    const box = $('dog'),
      dog = box.firstElementChild;
    const SAYS = ['woof!', '❤️', '…git push?', 'good build!', 'walkies?'];
    let x = 0,
      dir = 1,
      walk = null,
      petted = false;
    const pose = (p) => (dog.className = p);
    // the sprite faces left, so flip it when heading right
    const place = () => (dog.style.transform = `translateX(${x}px) scaleX(${dir > 0 ? -1 : 1})`);
    const nap = (ms) => new Promise((r) => setTimeout(r, ms));
    // wait for a one-shot pose (sit/stand) to finish; the timeout covers throttled background tabs
    const done = () =>
      Promise.race([
        new Promise((r) => dog.addEventListener('animationend', r, { once: true })),
        nap(600),
      ]);
    const say = (text) => {
      box.querySelector('.bub')?.remove();
      const b = document.createElement('b');
      b.className = 'bub';
      b.textContent = text;
      box.append(b);
      // beside the dog's head, on whichever side has room
      const w = dog.offsetWidth,
        room = box.clientWidth - (x + w);
      if (room > b.offsetWidth + 8) b.style.left = `${x + w}px`;
      else b.style.left = `${Math.max(0, x - b.offsetWidth)}px`;
      setTimeout(() => b.remove(), 1800);
    };
    const leg = async () => {
      const to = dir > 0 ? Math.max(0, box.clientWidth - dog.offsetWidth) : 0;
      const flip = `scaleX(${dir > 0 ? -1 : 1})`;
      pose('walk');
      walk = dog.animate(
        [{ transform: `translateX(${x}px) ${flip}` }, { transform: `translateX(${to}px) ${flip}` }],
        { duration: (Math.abs(to - x) / 55) * 1000 },
      );
      let arrived = false;
      try {
        await walk.finished;
        x = to;
        arrived = true;
      } catch {
        /* petted mid-walk: x was set by the click handler */
      }
      walk = null;
      place();
      return arrived;
    };
    dog.addEventListener('click', () => {
      if (walk?.playState === 'running') {
        x = new DOMMatrix(getComputedStyle(dog).transform).m41;
        petted = true;
        walk.cancel();
      } else say('❤️');
      track('dog_pet');
    });
    place();
    if (!reduce) {
      (async () => {
        for (;;) {
          if (document.hidden) {
            await new Promise((r) =>
              document.addEventListener('visibilitychange', r, { once: true }),
            );
          }
          const arrived = await leg();
          pose('sit');
          await done();
          pose('idle');
          if (petted) {
            petted = false;
            say('❤️');
            await nap(2500);
          } else if (Math.random() < 0.35) {
            const line = SAYS[Math.floor(Math.random() * SAYS.length)];
            if (line === 'woof!') pose('bark');
            say(line);
            await nap(1200);
            pose('idle');
            await nap(1500 + Math.random() * 1500);
          } else {
            await nap(2500 + Math.random() * 1500);
          }
          pose('stand');
          await done();
          if (arrived) dir = -dir;
          place();
        }
      })();
    }
  }

  /* ---- content (kept in sync with content.md) ---- */
  const WHOAMI = [
    ['role', '"TypeScript & AI engineer"'],
    ['experience', '"11 years building for the web"'],
    ['currentFocus', '"agent architecture, evals and Claude Code setups for teams"'],
    [
      'askMeAbout',
      '["Claude Code", "MCP servers", "agentic systems", "TypeScript", "JavaScript", "context engineering", "subagents & hooks", "evals"]',
    ],
  ];
  const STACK = [
    ['core', 'TypeScript · JavaScript · Node.js'],
    ['agents', 'Claude API · Claude Agent SDK · Claude Code'],
    ['context', 'MCP · RAG · prompt caching'],
  ];
  const SKILLS = [
    ['design', 'AI system design · multi-agent orchestration · agent architecture'],
    ['build', 'agent development · Claude API integration · Claude Code configuration'],
    ['tools', 'MCP server development · tool design · structured output'],
    ['prompts', 'context engineering · prompt engineering · model selection'],
    ['prod', 'evals & debugging · production reliability · AI app security'],
  ];
  const TOOLKIT = [
    [
      'Agents & orchestration',
      'an orchestrator splits the work · each subagent runs in its own clean context',
    ],
    ['Tools & MCP', 'few tools, sharp descriptions · errors that tell the model what to try next'],
    ['Claude Code', 'a team-maintained CLAUDE.md · hooks that catch what review used to'],
    [
      'Prompts & output',
      'criteria instead of adjectives · schemas instead of hope · retry with the validation error',
    ],
    [
      'Context & reliability',
      'cache the stable prefix · smallest model that passes the evals · hand off to a human with a summary',
    ],
    ['Ship-ready', 'trace every run · secrets never enter the context · evals in CI'],
  ];
  const NOW =
    'Turning messy business workflows into AI agents that cut manual work, speed up delivery and pay for themselves.';

  /* parts: [cls,text] | ['a',text,href] | ['row',label,value,'wide'?] | ['br'] */
  const rows = (list, cls = 'y', wide) => list.map(([k, v]) => ['row', k, v, wide, cls]);
  const whoamiParts = [
    ['v', 'const'],
    ['', ' vazgen = {\n'],
    ...WHOAMI.flatMap(([k, v]) => [
      ['', '  ' + k + ': '],
      ['p', v],
      ['', ',\n'],
    ]),
    ['', '};\n'],
    ['m', '// and you: a curious human (or a crawler, hi Googlebot 👋)'],
  ];

  const C = {
    about: {
      d: 'who is vazgen',
      tools: [['Read', '(vazgen/profile.md)', '11 years of web · 0 regrets']],
      r: [
        ['', 'Vazgen Vardevanyan: TypeScript & AI engineer.\n\n'],
        [
          '',
          '11 years building for the web. Now I build AI agents, tools and MCP servers that survive production, plus Claude Code setups that make teams faster.',
        ],
      ],
    },
    whoami: {
      d: 'the profile object',
      tools: [['Read', '(vazgen/whoami.ts)', 'typed, strict, no any']],
      r: whoamiParts,
    },
    stack: {
      d: 'tools of the trade',
      tools: [['Search', '(pattern: "**/*.ts")', 'way too many files']],
      r: rows(STACK),
    },
    skills: {
      d: 'what I do well',
      tools: [
        ['Search', '(pattern: "skills", path: "vazgen/")', '15 matches, deduped to 5 groups'],
      ],
      r: rows(SKILLS),
    },
    'ai-toolkit': {
      d: 'how I build with AI',
      tools: [['Read', '(vazgen/ai-toolkit.md)', '6 areas · how, not just what']],
      r: rows(TOOLKIT, 'p', true),
    },
    now: { d: "what I'm up to", r: [['', NOW]] },
    contact: {
      d: 'email, telegram, github',
      r: [
        ['row', 'email', ''],
        ['a', EMAIL, 'mailto:' + EMAIL],
        ['row', 'telegram', ''],
        ['a', '@' + TG, 'https://t.me/' + TG],
        ['row', 'github', ''],
        ['a', 'Vazgen7788', 'https://github.com/Vazgen7788'],
        ['br'],
        ['m', 'replies faster than your CI.'],
      ],
    },
    theme: { d: 'light, dark, auto, green or amber' },
    read: { d: 'scroll to the readable version' },
    help: { d: 'list commands' },
    clear: { d: 'clear the screen' },
  };
  const ALIAS = { ai: 'ai-toolkit', plain: 'read', '?': 'help' };
  const FILES = {
    'about.md': 'about',
    'whoami.ts': 'whoami',
    'stack.ts': 'stack',
    'skills.md': 'skills',
    'ai-toolkit.md': 'ai-toolkit',
    'now.md': 'now',
    'contact.json': 'contact',
  };
  const EGG = {
    'rm -rf /': [
      ['y', '⚠ '],
      ['', 'Nice try. My hooks block that. '],
      ['m', '(denied by PreToolUse hook)'],
    ],
    coffee: [
      ['y', "   ( (\n    ) )\n  ........\n  |      |]\n  \\      /\n   `----'\n"],
      ['', 'Refactoring fuel loaded.'],
    ],
    ls: [
      ['s', Object.keys(FILES).join('  ') + '  .secrets'],
      ['m', '\n(try cat about.md, or cat .secrets)'],
    ],
    'cat .secrets': [
      ['y', 'OPENAI_API_KEY'],
      ['', '=nice-try\n'],
      ['y', 'ANTHROPIC_API_KEY'],
      ['', '=also-nice-try\n\n'],
      ['m', 'Deny rules keep secrets out of my context. Including from you.'],
    ],
    exit: [
      ['', 'Leaving already? '],
      ['p', '/contact'],
      ['', ' is right there.'],
    ],
    claude: [['m', "already running. you're talking to it… sort of."]],
  };
  C.help.r = [
    ['m', 'commands:\n'],
    ...Object.keys(C).map((k) => ['row', k, C[k].d, 'mid', 'p']),
    ['br'],
    ['m', '…and a few hidden ones. curiosity is rewarded.'],
  ];

  /* ---- the readable section's whoami/stack/skills are written into index.html by tools/build-site.mjs ---- */
  const esc = (s) =>
    s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  /* ---- terminal engine ---- */
  let stick = true;
  out.addEventListener('scroll', () => {
    stick = out.scrollHeight - out.scrollTop - out.clientHeight < 80;
  });
  const pin = () => {
    if (stick) out.scrollTop = out.scrollHeight;
  };
  const line = (html) => {
    const d = document.createElement('div');
    d.className = 'ln';
    d.innerHTML = html;
    out.appendChild(d);
    pin();
    return d;
  };
  let skip = false;
  const wait = (ms) => new Promise((r) => setTimeout(r, reduce || skip ? 0 : ms));
  async function stream(parts) {
    const d = line('');
    d.setAttribute('aria-hidden', 'true');
    let target = d,
      sr = '';
    const type = async (el, t) => {
      if (reduce || skip) {
        el.textContent = t;
        pin();
        return;
      }
      for (let i = 0; i < t.length; i += 3) {
        if (skip) {
          el.textContent = t;
          pin();
          break;
        }
        el.textContent = t.slice(0, i + 3);
        pin();
        await wait(7);
      }
    };
    for (const p of parts) {
      const [c, t, x, wide, lc] = p;
      if (c === 'br') {
        target = d;
        d.appendChild(document.createTextNode('\n'));
        sr += '\n';
        continue;
      }
      if (c === 'row') {
        const r = document.createElement('div');
        r.className = 'row' + (wide ? ' ' + (wide === true ? 'wide' : wide) : '');
        const b = document.createElement('b');
        b.className = lc || 'y';
        b.textContent = t;
        const v = document.createElement('span');
        r.append(b, v);
        d.appendChild(r);
        target = v;
        sr += '\n' + t + ': ';
        await type(v, x);
        sr += x;
        continue;
      }
      if (c === 'a') {
        const a = document.createElement('a');
        a.href = x;
        if (/^https?:/.test(x)) {
          a.target = '_blank';
          a.rel = 'noopener';
        }
        target.appendChild(a);
        await type(a, t);
        sr += t;
        continue;
      }
      const sp = document.createElement('span');
      if (c) sp.className = c;
      target.appendChild(sp);
      await type(sp, t);
      sr += t;
    }
    const s = document.createElement('div');
    s.className = 'sr';
    s.textContent = sr.trim();
    out.appendChild(s);
    pin();
  }
  let busy = false;
  const queue = [];
  const hist = [];
  let hi = 0;
  function run(raw, opt = {}) {
    const v = String(raw).trim();
    if (!v) return;
    if (busy) {
      queue.push([v, opt]);
      skip = true;
      return;
    }
    exec(v, opt);
  }
  async function exec(v, { record = true, source } = {}) {
    busy = true;
    skip = false;
    if (record) {
      hist.push(v);
      hi = hist.length;
    }
    try {
      let k = v.replace(/^\//, '').toLowerCase().replace(/\s+/g, ' ');
      if (own(ALIAS, k)) k = ALIAS[k];
      const cat = k.match(/^cat (\S+)$/);
      if (cat && own(FILES, cat[1])) k = FILES[cat[1]];
      line(`<span class="p">❯</span> ${esc(v)}`);
      if (source) {
        const name = own(EGG, k)
          ? 'egg:' + k
          : own(C, k) || /^theme( |$)/.test(k)
            ? k.split(' ')[0]
            : 'unknown';
        track('command', { command: name, source });
      }
      if (k === 'clear') {
        out.innerHTML = '';
        stick = true;
        return;
      }
      if (k === 'read') {
        $('read').scrollIntoView();
        return;
      }
      const tm = k.match(/^theme(?: (.+))?$/);
      if (tm) {
        const arg = tm[1];
        const QUIP = {
          light: 'Lights on. For people who code outdoors.',
          dark: 'Back to the dark side. Your eyes say thanks.',
          green: "Phosphor on. It's 1983 and the build is green.",
          amber: 'Amber terminal. Warm glow, cold coffee.',
        };
        if (own(QUIP, arg) || arg === 'auto') {
          setTheme(arg);
          track('theme_change', { theme: arg, source: 'command' });
          await stream([
            ['row', 'theme', arg === 'auto' ? `auto (your system says ${shown()})` : arg, '', 'y'],
            ['br'],
            ['m', arg === 'auto' ? 'Following your system again.' : QUIP[arg]],
          ]);
        } else {
          await stream([
            ...(arg ? [['', 'unknown theme: '], ['y', arg], ['br']] : []),
            [
              'row',
              'theme',
              saved() ? `${saved()} (saved)` : `auto (your system says ${shown()})`,
              '',
              'y',
            ],
            ['br'],
            ['m', 'usage: theme light | dark | auto | green | amber'],
          ]);
        }
        line('&nbsp;');
        return;
      }
      if (own(EGG, k)) {
        await wait(250);
        await stream(EGG[k]);
        line('&nbsp;');
        if (k === 'exit') setTimeout(closeWin, 700);
        return;
      }
      if (!own(C, k)) {
        const th = line('<span class="m">● thinking…</span>');
        await wait(500);
        th.remove();
        await stream([
          ['', 'command not found: '],
          ['y', v],
          ['', "\nI'm a terminal, not a mind reader (yet). Try "],
          ['p', 'help'],
          ['', '.'],
        ]);
        line('&nbsp;');
        return;
      }
      for (const [t, a, res] of C[k].tools || []) {
        line(`<span class="p">●</span> <span class="s">${t}</span>${esc(a)}`);
        await wait(300);
        line(`<span class="m">  ⎿ ${esc(res)}</span>`);
        await wait(120);
      }
      await stream(C[k].r);
      line('&nbsp;');
    } catch (err) {
      console.error(err);
      line('<span class="y">something broke. even agents have bad days. try again?</span>');
    } finally {
      busy = false;
      skip = false;
      if (queue.length) {
        const [n, o] = queue.shift();
        exec(n, o);
      }
    }
  }
  /* ---- intro: a short boot log (first visit per tab, and after closing the window), then the banner ---- */
  const BOOT = [
    '<span class="m">vazgen-os 11.0 · tty1</span>',
    '<span class="p">[ ok ]</span> mounting /home/vazgen',
    '<span class="p">[ ok ]</span> loading typescript runtime',
    '<span class="p">[ ok ]</span> starting mcp servers <span class="m">··· 3 online</span>',
    '<span class="p">[ ok ]</span> spawning subagents <span class="m">··· ready</span>',
    '<span class="p">[ ok ]</span> hooks armed: format, lint',
  ];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function intro(boot) {
    if (boot && !reduce) {
      busy = true;
      let cut = false;
      const stop = () => (cut = true);
      const EVS = ['keydown', 'pointerdown', 'wheel'];
      for (const t of EVS) addEventListener(t, stop, { passive: true });
      for (const h of BOOT) {
        if (cut) break;
        line(h);
        await sleep(80);
      }
      if (!cut) await sleep(300);
      for (const t of EVS) removeEventListener(t, stop);
      out.innerHTML = '';
      busy = false;
    }
    line('<div class="big">vazgen.</div>');
    line('<span class="m">Engineering strategy first. AI agents for the execution.</span>');
    line('&nbsp;');
    run('about', { record: false });
    while (busy) await new Promise((r) => setTimeout(r, 50));
    line(
      `<span class="m">Type <span class="p">help</span>, click a command below, or press <kbd>${KEY}</kbd>. Psst: hidden commands exist.</span>`,
    );
  }
  let booted = false;
  try {
    booted = sessionStorage.getItem('booted') === '1';
    sessionStorage.setItem('booted', '1');
  } catch {
    /* storage blocked: boot every time */
  }
  intro(!booted);

  /* ---- input: history + tab completion ---- */
  const all = [
    ...Object.keys(C),
    ...Object.keys(ALIAS),
    ...Object.keys(EGG),
    'theme light',
    'theme dark',
    'theme auto',
    'theme green',
    'theme amber',
    ...Object.keys(FILES).map((f) => 'cat ' + f),
  ];
  let tabList = null,
    tabI = 0;
  $('f').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = cmd.value;
    cmd.value = '';
    run(v, { source: 'typed' });
  });
  cmd.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') tabList = null;
    if (e.key === 'ArrowUp' && hist.length) {
      hi = Math.max(0, hi - 1);
      cmd.value = hist[hi];
      e.preventDefault();
    }
    if (e.key === 'ArrowDown' && hist.length) {
      hi = Math.min(hist.length, hi + 1);
      cmd.value = hist[hi] || '';
      e.preventDefault();
    }
    if (e.key === 'Tab') {
      if (!tabList) {
        const q = cmd.value.replace(/^\//, '').toLowerCase();
        if (!q) return;
        tabList = all.filter((x) => x.startsWith(q));
        tabI = 0;
      } else tabI = (tabI + 1) % tabList.length;
      if (tabList.length) {
        cmd.value = tabList[tabI];
        e.preventDefault();
      } else tabList = null;
    }
  });
  $('out').addEventListener('click', () => {
    if (matchMedia('(pointer:fine)').matches && !getSelection().toString())
      cmd.focus({ preventScroll: true });
  });

  /* ---- chips ---- */
  const chips = $('chips');
  chips.innerHTML = ['about', 'whoami', 'stack', 'skills', 'ai-toolkit', 'now', 'contact', 'help']
    .map((k) => `<button type="button" data-k="${k}">/${k}</button>`)
    .join('');
  chips.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) run(b.dataset.k, { source: 'chip' });
  });

  /* ---- command palette ---- */
  const pk = $('pk');
  pk.textContent = KEY;
  const pal = $('pal'),
    pq = $('pq'),
    pl = $('pl');
  let sel = 0,
    items = [],
    prevFocus = null;
  const drawPal = () => {
    const q = pq.value.toLowerCase();
    items = Object.keys(C).filter((k) => k.includes(q) || C[k].d.toLowerCase().includes(q));
    sel = Math.min(sel, Math.max(items.length - 1, 0));
    pl.innerHTML = items
      .map(
        (k, i) =>
          `<li id="opt-${i}" role="option" aria-selected="${i === sel}" data-k="${k}" class="${i === sel ? 'on' : ''}">${k}<span>${esc(C[k].d)}</span></li>`,
      )
      .join('');
    if (items.length) pq.setAttribute('aria-activedescendant', 'opt-' + sel);
    else pq.removeAttribute('aria-activedescendant');
  };
  const isOpen = () => pal.classList.contains('on');
  const openPal = () => {
    prevFocus = document.activeElement;
    pal.classList.add('on');
    track('palette_open');
    pq.value = '';
    sel = 0;
    drawPal();
    pq.focus();
  };
  const closePal = (restore = true) => {
    pal.classList.remove('on');
    if (restore && prevFocus && prevFocus.focus) prevFocus.focus({ preventScroll: true });
  };
  const pick = (k) => {
    closePal(false);
    cmd.focus();
    run(k, { source: 'palette' });
  };
  pk.addEventListener('click', openPal);
  addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      isOpen() ? closePal() : openPal();
    } else if (e.key === 'Escape' && isOpen()) {
      e.preventDefault();
      closePal();
    }
  });
  pq.addEventListener('input', () => {
    sel = 0;
    drawPal();
  });
  pq.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      return;
    }
    if (e.key === 'ArrowDown' && items.length) {
      sel = (sel + 1) % items.length;
      drawPal();
      e.preventDefault();
    }
    if (e.key === 'ArrowUp' && items.length) {
      sel = (sel - 1 + items.length) % items.length;
      drawPal();
      e.preventDefault();
    }
    if (e.key === 'Enter' && items[sel]) {
      e.preventDefault();
      pick(items[sel]);
    }
  });
  pl.addEventListener('click', (e) => {
    const li = e.target.closest('li');
    if (li) pick(li.dataset.k);
  });
  pal.addEventListener('click', (e) => {
    if (e.target === pal) closePal();
  });

  /* ---- window: the dots work (close, minimize, maximize), double-click the bar to maximize, drag it around ---- */
  const win = document.querySelector('.win'),
    hero = win.parentElement,
    bar = win.querySelector('.bar'),
    desk = $('desk');
  const state = (s) => {
    hero.classList.remove('closed', 'min', 'max');
    if (s) hero.classList.add(s);
  };
  const is = (s) => hero.classList.contains(s);
  const hide = (s) => {
    // the icon appears where the window was: its centre when closed, its bottom edge (where it shrinks to) when minimized
    desk.style.left = win.offsetLeft + win.offsetWidth / 2 + dx + 'px';
    desk.style.top =
      win.offsetTop + (s === 'min' ? win.offsetHeight : win.offsetHeight / 2) + dy + 'px';
    state(s);
    desk.dataset.mode = s;
    desk.hidden = false;
    desk.focus({ preventScroll: true });
  };
  const closeWin = () => {
    if (is('closed')) return;
    skip = true;
    queue.length = 0;
    hide('closed');
    track('window', { action: 'close' });
  };
  const minWin = () => {
    hide('min');
    track('window', { action: 'minimize' });
  };
  const maxWin = () => {
    const on = !is('max');
    const flip = () => {
      state(on ? 'max' : null);
      if (!on && (dx || dy)) clamp(); // the viewport may have changed while maximized
    };
    if (document.startViewTransition && !reduce) document.startViewTransition(flip);
    else flip();
    track('window', { action: on ? 'maximize' : 'restore' });
  };
  const ACT = { close: closeWin, min: minWin, max: maxWin };
  bar.addEventListener('click', (e) => {
    const d = e.target.closest('.dot');
    if (d) ACT[d.dataset.a]();
  });
  bar.addEventListener('dblclick', (e) => {
    if (!e.target.closest('button')) maxWin();
  });
  desk.addEventListener('click', async () => {
    const fresh = is('closed');
    desk.hidden = true;
    state(null);
    cmd.focus({ preventScroll: true });
    track('window', { action: fresh ? 'reopen' : 'restore' });
    if (!fresh) return;
    while (busy) await sleep(50);
    out.innerHTML = '';
    stick = true;
    intro(true);
  });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !e.defaultPrevented && is('max')) maxWin();
  });
  let dx = 0,
    dy = 0,
    dragged = false;
  // layout boxes (offset*) ignore translate and scale, so this is right even while the window is
  // minimized, closed or animating; maximized it's fixed to the viewport, so wait until it's restored
  const clamp = () => {
    if (is('max')) return;
    const left = win.offsetLeft,
      top = win.offsetTop;
    dx = Math.min(Math.max(dx, 160 - left - win.offsetWidth), hero.clientWidth - left - 160);
    dy = Math.min(Math.max(dy, -top), hero.clientHeight - top - 44);
    win.style.setProperty('--dx', dx + 'px');
    win.style.setProperty('--dy', dy + 'px');
  };
  const canDrag = matchMedia('(pointer: fine) and (min-width: 601px)');
  bar.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest('button') || is('max') || !canDrag.matches) return;
    e.preventDefault();
    const sx = e.clientX - dx,
      sy = e.clientY - dy;
    bar.setPointerCapture(e.pointerId);
    win.classList.add('drag');
    const move = (ev) => {
      dx = ev.clientX - sx;
      dy = ev.clientY - sy;
      clamp();
    };
    const up = () => {
      bar.removeEventListener('pointermove', move);
      bar.removeEventListener('pointerup', up);
      bar.removeEventListener('pointercancel', up);
      win.classList.remove('drag');
      if (!dragged && (dx || dy)) {
        dragged = true;
        track('window', { action: 'drag' });
      }
    };
    bar.addEventListener('pointermove', move);
    bar.addEventListener('pointerup', up);
    bar.addEventListener('pointercancel', up);
  });
  addEventListener('resize', () => {
    if (dx || dy) clamp();
  });

  /* ---- analytics: contact clicks (terminal + reading view) and first view of the reading section ---- */
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[href]');
    if (!a) return;
    const h = a.getAttribute('href');
    const method = h.startsWith('mailto:')
      ? 'email'
      : h.includes('t.me/')
        ? 'telegram'
        : h.includes('github.com/Vazgen7788')
          ? 'github'
          : null;
    if (method)
      track('contact_click', { method, location: a.closest('#read') ? 'read' : 'terminal' });
  });
  const readIO = new IntersectionObserver((es) => {
    if (es.some((x) => x.isIntersecting)) {
      track('read_view');
      readIO.disconnect();
    }
  });
  readIO.observe($('read'));
}
