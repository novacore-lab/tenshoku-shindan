(function () {
  'use strict';
  const ROOT = '/tenshoku-shindan/';
  const MID = 'G-90J1ZQGPLF';
  const KEY = 'tenshokuAttributionV1';
  const OPT = 'tenshokuAnalyticsDisabled';
  const page = (location.pathname.split('/').pop() || 'index.html').replace(/\.html$/, '');
  const clean = (s, fallback) => /^[a-zA-Z0-9]{1,50}$/.test(s || '') ? s : fallback;
  const articleId = (name) => /^[a-zA-Z0-9-]{1,50}$/.test(name) ? name : 'page';
  const params = new URLSearchParams(location.search);
  const now = Date.now();
  let attribution = {source:'direct', medium:'none', campaign:'none', post:'none', time:now};
  let disabled = false;
  try { disabled = localStorage.getItem(OPT) === '1'; } catch (_) {}
  let ref = null;
  try { ref = new URL(document.referrer); } catch (_) {}
  const sameSite = url => url?.origin === location.origin && url.pathname.startsWith(ROOT);
  const restaurantPaths = new Set(['', 'index.html', 'inshoku.html', 'inshoku-tokyo.html', 'inshoku-osaka.html', 'inshoku-yokohama.html', 'inshoku-saitama.html', 'inshoku-chiba.html', 'inshoku-nagoya.html', 'inshoku-working-hours.html', 'inshoku-shift-check.html', 'inshoku-sv-career.html', 'inshoku-first-job.html', 'inshoku-interview-schedule.html']);
  const isRestaurantPath = url => sameSite(url) && restaurantPaths.has(url.pathname.slice(ROOT.length));
  const isRestaurantCampaign = campaign => /^itk\d{4}(0[1-9]|1[0-2])$/.test(campaign);
  const isConsultationCampaign = campaign => /^career\d{4}(0[1-9]|1[0-2])$/.test(campaign);
  const isPilotAd = content => /^ad[1-9]\d{0,3}$/.test(content);
  try {
    const old = JSON.parse(sessionStorage.getItem(KEY));
    if (old && now - old.time < 1800000 && (!ref || sameSite(ref)) &&
        (!isConsultationCampaign(old.campaign) || page === 'careerconsultation')) attribution = old;
  } catch (_) {}
  if (ref && !sameSite(ref)) {
    const fromGoogleSearch = /^(www\.)?google\.(com|co\.jp)$/.test(ref.hostname);
    const fromX = /^(www\.)?(t\.co|x\.com|twitter\.com)$/.test(ref.hostname);
    attribution = {source:fromGoogleSearch ? 'google' : fromX ? 'x' : 'referral',medium:fromGoogleSearch ? 'organic' : 'referral',campaign:'none',post:'none',time:now};
  }
  // Only planned campaign tokens are accepted; never copy arbitrary URLs or quiz answers.
  const source = params.get('utm_source');
  const medium = params.get('utm_medium');
  const campaign = params.get('utm_campaign') || '';
  const content = params.get('utm_content') || '';
  const companyResearchPilot = page === 'companyresearch' && /^test\d{4}(0[1-9]|1[0-2])$/.test(campaign);
  const consultationPilot = page === 'careerconsultation' && isConsultationCampaign(campaign) && isPilotAd(content);
  const restaurantGuidePilot = isRestaurantCampaign(campaign) && isRestaurantPath(location) &&
    (page === 'inshoku-working-hours' || page === 'inshoku-shift-check' || isRestaurantPath(ref));
  const shiftConsultationPilot = page === 'inshoku-shift-consult' && isRestaurantCampaign(campaign) && isPilotAd(content);
  if (source === 'google' && medium === 'cpc' && (companyResearchPilot || restaurantGuidePilot || shiftConsultationPilot || consultationPilot)) {
    attribution = {source, medium, campaign, post:isPilotAd(content) ? content : 'none', time:now};
  } else if (['instagram','threads'].includes(source) && medium === 'social' &&
      ['sanjudai','careerconsultation','michi'].includes(page) && /^careerSocial\d{4}(0[1-9]|1[0-2])$/.test(campaign) &&
      /^(?:profile|p[1-9]\d{0,5}|story[1-9]\d{0,5}|reel[1-9]\d{0,5})$/.test(content)) {
    attribution = {source, medium, campaign, post:content, time:now};
  } else if (['x','twitter','note'].includes(source)) {
    const normalizedSource = source === 'twitter' ? 'x' : source;
    const regularXCampaign = normalizedSource === 'x' && /^daily\d{4}(0[1-9]|1[0-2])$/.test(campaign);
    const shiftShare = page === 'inshoku-shift-check' && normalizedSource === 'x' &&
      medium === 'social' && campaign === 'shiftshare' && content === 'shiftshare';
    const post = normalizedSource === 'x' && /^\d{1,20}$/.test(content) ? 'p' + content : content;
    attribution = {source:normalizedSource,
      medium:['social','paidSocial'].includes(medium) ? medium : 'social',
      campaign:/^test\d{6}$/.test(campaign) || regularXCampaign || shiftShare ? campaign : 'none',
      post:/^(p\d{1,20}|profile|pinned)$/.test(post) || shiftShare ? post : 'none',time:now};
  }
  attribution.time = now;
  try { if (!disabled) sessionStorage.setItem(KEY, JSON.stringify(attribution)); } catch (_) {}
  const campaignParams = {
    utm_source:attribution.source, utm_medium:attribution.medium,
    utm_campaign:attribution.campaign, utm_content:attribution.post,
  };
  const restaurantSocialPost = attribution.source === 'x' && attribution.medium === 'social' &&
    /^(?:daily\d{4}(?:0[1-9]|1[0-2])|test\d{6})$/.test(attribution.campaign) && /^p\d{1,20}$/.test(attribution.post);
  const restaurantSearchAd = attribution.source === 'google' && attribution.medium === 'cpc' &&
    isRestaurantCampaign(attribution.campaign) && isPilotAd(attribution.post);
  const carryRestaurantAttribution = !disabled && isRestaurantPath(location) && (restaurantSocialPost || restaurantSearchAd);
  function carryAttributionToArticle(a) {
    if (!carryRestaurantAttribution) return;
    const href = a.getAttribute('href');
    if (!href) return;
    let url;
    try { url = new URL(href, location.href); } catch (_) { return; }
    if (!isRestaurantPath(url) || url.pathname === location.pathname) return;
    const names = Object.keys(campaignParams);
    if (names.some(name => url.searchParams.has(name))) return;
    for (const name of names) url.searchParams.set(name, campaignParams[name]);
    a.setAttribute('href', url.pathname + url.search + url.hash);
  }
  const context = {article_id:articleId(page),traffic_source:attribution.source,
    traffic_medium:attribution.medium,campaign_id:attribution.campaign,post_id:attribution.post};
  const live = location.hostname === 'novacore-lab.github.io' && location.pathname.startsWith(ROOT);
  window.dataLayer = window.dataLayer || [];
  function gtag(){ window.dataLayer.push(arguments); }
  window.gtag = gtag;
  if (live && !disabled) {
    const safeUrl = new URL(location.origin + location.pathname);
    if (['x','note','instagram','threads'].includes(attribution.source) || attribution.source === 'google' && attribution.medium === 'cpc') {
      for (const [name, value] of Object.entries(campaignParams)) safeUrl.searchParams.set(name, value);
    }
    gtag('js', new Date());
    gtag('config', MID, Object.assign({},context,{page_location:safeUrl.href,page_referrer:ref ? ref.origin : '',
      cookie_path:ROOT,allow_google_signals:false,allow_ad_personalization_signals:false}));
    const script = document.createElement('script');
    script.async = true; script.src = 'https://www.googletagmanager.com/gtag/js?id=' + MID;
    document.head.appendChild(script);
  }
  function event(name, extra) {
    if (disabled) return;
    const data = Object.assign({},context,extra);
    if (live) gtag('event',name,data);
    else document.dispatchEvent(new CustomEvent('measurement-preview',{detail:{name,data}}));
  }
  const programMap = {'5O7E':'onecareer','3AW0':'miidas'};
  const itkPlacement = {
    index: { cta: 'homeItk', reportPage: 'index' },
    inshoku: { cta: 'quizEarlyItk', resultCta: 'quizResultItk', reportPage: 'inshoku' },
    'inshoku-working-hours': { cta: 'guideItk', reportPage: 'inshokuWorkingHours' },
    'inshoku-shift-check': { cta: 'shiftCheckItk', reportPage: 'inshokuShiftCheck' },
    'inshoku-shift-consult': { cta: 'shiftPilotItk', reportPage: 'inshokuShiftConsult' },
    'inshoku-tokyo': { cta: 'tokyoDirectItk', resultCta: 'tokyoProcessItk', reportPage: 'inshokuTokyo' },
    'inshoku-yokohama': { cta: 'yokohamaGuideItk', reportPage: 'inshokuYokohama' },
    'inshoku-saitama': { cta: 'saitamaGuideItk', reportPage: 'inshokuSaitama' },
    'inshoku-chiba': { cta: 'chibaGuideItk', reportPage: 'inshokuChiba' },
    'inshoku-sv-career': { cta: 'svGuideItk', reportPage: 'inshokuSvCareer' },
    'inshoku-first-job': { cta: 'firstJobItk', reportPage: 'inshokuFirstJob' },
    'inshoku-interview-schedule': { cta: 'workingInterviewItk', reportPage: 'inshokuInterviewSchedule' },
  }[page];
  const foodsConsultationPages = new Set(['index', 'inshoku', 'inshoku-working-hours', 'inshoku-shift-check', 'inshoku-tokyo', 'inshoku-osaka', 'inshoku-yokohama', 'inshoku-saitama', 'inshoku-chiba', 'inshoku-nagoya', 'inshoku-sv-career', 'inshoku-first-job', 'inshoku-interview-schedule']);
  const afbQuizPage = new Map([['daini', 'secondcareer'], ['sanjudai', 'earlythirties']]).get(page);
  function affiliate(a) {
    try {
      const u = new URL(a.getAttribute('href'),location.href);
      if (u.hostname === 'px.a8.net' && u.pathname === '/svt/ejp') {
        const mat = (u.searchParams.get('a8mat') || '').split(/[ +]/);
        const material = a.closest('[data-a8-material]');
        return {network:'a8',program:a.dataset.program || material?.dataset.program || programMap[mat[2]] || clean(mat[2],'other')};
      }
      if (foodsConsultationPages.has(page) && /^(?:www\.)?rentracks\.jp$/.test(u.hostname) && u.pathname === '/adx/r.html') {
        return {network:'rentracks',program:clean(a.dataset.program,'foodslabo')};
      }
      if (u.hostname === 't.afi-b.com') return {network:'afb',program:a.dataset.program || clean((u.searchParams.get('a') || '').replace(/[^a-z0-9]/gi,''),'other')};
    } catch (_) {}
    return null;
  }
  function explicitPlacement(a) {
    return a.dataset.cta || a.closest('[data-a8-material]')?.dataset.cta;
  }
  const consultationEntryPlacements = new Map([
    ['', 'homeConsultationOffer'],
    ['index.html', 'homeConsultationOffer'],
    ['daini.html', 'dainiConsultationOffer'],
    ['general.html', 'generalConsultationOffer'],
    ['hanbai.html', 'hanbaiConsultationOffer'],
    ['medical.html', 'medicalConsultationOffer'],
    ['reha.html', 'rehaConsultationOffer'],
    ['sanjudai.html', 'sanjudaiConsultationOffer'],
    ['chihou.html', 'chihouConsultationOffer'],
    ['josei.html', 'joseiConsultationOffer'],
  ]);
  function ctaId(a) {
    const placement = explicitPlacement(a);
    const previousPage = sameSite(ref) ? ref.pathname.slice(ROOT.length) : '';
    if (page === 'careerconsultation' && placement === 'consultationOffer' && sameSite(ref)) {
      return consultationEntryPlacements.get(previousPage) || placement;
    }
    if (page === 'companyresearch' && previousPage === 'daini.html') {
      if (placement === 'articleTop') return 'dainiResearchTop';
      if (placement === 'articleBottom') return 'dainiResearchBottom';
      if (placement === 'selectionSignupOffer') return 'dainiSelectionSignupOffer';
    }
    const fromRestaurantGuide = ref?.origin === location.origin && ref.pathname === ROOT + 'inshoku-working-hours.html';
    const fromTokyoGuide = ref?.origin === location.origin && ref.pathname === ROOT + 'inshoku-tokyo.html';
    const fromYokohamaGuide = previousPage === 'inshoku-yokohama.html';
    const fromChibaGuide = previousPage === 'inshoku-chiba.html';
    if (page === 'inshoku-working-hours' && placement === 'guideFoods' && sameSite(ref)) {
      if (previousPage === 'inshoku.html') return 'quizGuideFoods';
      if (previousPage === 'inshoku-first-job.html') return 'firstJobGuideFoods';
      if (previousPage === 'inshoku-shift-check.html') return 'shiftGuideFoods';
      if (fromTokyoGuide) return 'tokyoGuideFoodsHelp';
      if (fromYokohamaGuide) return 'yokohamaGuideFoodsHelp';
      if (fromChibaGuide) return 'chibaGuideFoodsHelp';
      if (previousPage === 'inshoku-nagoya.html') return 'nagoyaGuideFoodsHelp';
    }
    if (page === 'inshoku-shift-check' && placement === 'shiftCheckItk') {
      if (fromRestaurantGuide) return 'shiftCheckHours';
      if (fromTokyoGuide) return 'shiftCheckTokyo';
      if (fromYokohamaGuide) return 'shiftCheckYokohama';
      if (fromChibaGuide) return 'shiftCheckChiba';
    }
    if (page === 'inshoku-working-hours' && placement === 'guideItk' && fromTokyoGuide) return 'tokyoGuideItk';
    if (page === 'inshoku-working-hours' && placement === 'guideItk' && fromChibaGuide) return 'chibaGuideItkHelp';
    if (page === 'index' && placement === 'homeItk' && fromRestaurantGuide) return 'guideItk';
    if (placement) return clean(placement,'cta');
    if (a.closest('.sticky-cta')) return 'sticky';
    const area = a.closest('#result') || document.querySelector('main') || document.body;
    const links = Array.from(area.querySelectorAll('a')).filter(x=>affiliate(x));
    const kind = a.classList.contains('cta-sub') ? 'sub' : 'cta';
    return kind + Math.max(1,links.indexOf(a)+1);
  }
  function decorate(a) {
    if (page === 'michi') return; // Keep approved Michi affiliate URLs intact.
    const info = affiliate(a);
    if (!info) return;
    const issuedMaterial = info.network === 'a8' && a.closest('[data-a8-material]');
    const placement = explicitPlacement(a);
    const trackItk = issuedMaterial && info.program === 'itk' && itkPlacement && placement &&
      (itkPlacement.cta === placement || itkPlacement.resultCta === placement);
    if (issuedMaterial && !trackItk) return;
    if (!issuedMaterial) a.rel = Array.from(new Set((a.rel || '').split(/\s+/).filter(Boolean).concat(['sponsored','nofollow']))).join(' ');
    if (disabled) return;
    if (info.network === 'afb' && afbQuizPage) {
      const href = a.getAttribute('href');
      const url = new URL(href, location.href);
      if (url.origin !== 'https://t.afi-b.com' || url.pathname !== '/visit.php' ||
          !url.searchParams.get('a') || !url.searchParams.get('p') ||
          Array.from(url.searchParams.keys()).some(key => /^id[1-5]$/.test(key))) return;
      const hashAt = href.indexOf('#');
      const base = hashAt < 0 ? href : href.slice(0, hashAt);
      const fragment = hashAt < 0 ? '' : href.slice(hashAt);
      a.setAttribute('href', `${base}&id1=jobquiz&id2=${afbQuizPage}${fragment}`);
      return;
    }
    if (info.network !== 'a8') return;
    // Preserve the issued a8mat bytes (including literal '+'); append only A8's documented id1-id5.
    let href = a.getAttribute('href');
    const a8Page = trackItk ? itkPlacement.reportPage : clean(page,'page');
    const values = [attribution.source, attribution.post, a8Page, ctaId(a), attribution.campaign];
    values.forEach((v,i)=>{
      const key = 'id'+(i+1);
      href = href.replace(new RegExp('([?&])'+key+'=[^&#]*','g'),'$1').replace(/[?&]$/,'').replace(/&&/g,'&');
      const hashAt = href.indexOf('#');
      const hash = hashAt < 0 ? '' : href.slice(hashAt);
      const base = hashAt < 0 ? href : href.slice(0,hashAt);
      href = base + (base.includes('?') ? '&' : '?') + key + '=' + clean(v,'none') + hash;
    });
    if (a.getAttribute('href') !== href) a.setAttribute('href',href);
  }
  const measuredPlacements = new Set([
    'homeItk', 'quizEarlyItk', 'quizResultItk', 'guideItk', 'shiftCheckItk', 'shiftPilotItk', 'shiftCheckHours', 'shiftCheckTokyo', 'shiftCheckYokohama', 'tokyoGuideItk', 'tokyoDirectItk', 'tokyoProcessItk', 'yokohamaGuideItk', 'svGuideItk', 'firstJobItk', 'workingInterviewItk', 'workingInterviewFoods',
    'homeRegionFoods', 'guideFoods', 'quizGuideFoods', 'firstJobGuideFoods', 'shiftGuideFoods', 'shiftCheckFoods', 'tokyoGuideFoods', 'tokyoProcessFoods', 'tokyoGuideFoodsHelp', 'osakaGuideFoods', 'osakaShiftFoods', 'yokohamaGuideFoods', 'yokohamaGuideFoodsHelp', 'svGuideFoods', 'firstJobFoods', 'earlyConsult', 'resultRegionFoods', 'resultConsult', 'stickyConsult',
    'medicalRoleOffer', 'medicalResultOffer',
    'saitamaGuideItk', 'saitamaGuideFoods',
    'chibaGuideItk', 'chibaGuideFoods', 'chibaGuideItkHelp', 'chibaGuideFoodsHelp', 'shiftCheckChiba',
    'nagoyaGuideFoods', 'nagoyaGuideFoodsHelp', 'sapporoGuideFoods',
    'chihouConsultationOffer', 'joseiConsultationOffer', 'rehaConsultationOffer', 'dainiDirectKarinavi',
    'articleTop', 'articleBottom', 'dainiResearchTop', 'dainiResearchBottom', 'selectionSignupOffer', 'dainiSelectionSignupOffer', 'consultationOffer', 'consultationAfterPrep', 'homeConsultationOffer', 'dainiConsultationOffer', 'generalConsultationOffer', 'hanbaiConsultationOffer', 'medicalConsultationOffer', 'sanjudaiConsultationOffer', 'quizResearchOffer', 'quizPrimaryMiidas', 'quizCompareMiidas', 'quizPrimaryResearch', 'quizCompareResearch',
  ]);
  const seenPlacements = new Set();
  const homeMeasuredNavigation = new Map([
    ['homeRestaurantQuiz', 'inshoku'],
    ['homeRegionTokyo', 'inshoku-tokyo'],
    ['homeRegionYokohama', 'inshoku-yokohama'],
    ['homeRegionSaitama', 'inshoku-saitama'],
    ['homeRegionChiba', 'inshoku-chiba'],
  ]);
  const observedLinks = new WeakSet();
  function recordPlacement(a, info) {
    const id = ctaId(a);
    const placement = id + '/' + info.program;
    if (!measuredPlacements.has(id) || seenPlacements.has(placement)) return;
    seenPlacements.add(placement);
    event('affiliate_cta_view',{network:info.network,program_id:info.program,cta_id:id,link_id:id});
  }
  const placementObserver = !disabled && typeof IntersectionObserver === 'function' ? new IntersectionObserver(entries=>{
    for (const entry of entries) {
      if (!entry.isIntersecting || entry.intersectionRatio < .5) continue;
      const info = affiliate(entry.target);
      if (info) recordPlacement(entry.target, info);
      placementObserver.unobserve(entry.target);
    }
  },{threshold:.5}) : null;
  // The five expired afb creatives fall back to the service's official page, without attribution.
  const expiredOfficial = new Map([
    ['r6873w-6276811K','https://next.rikunabi.com/'],
    ['968723-W528197J','https://www.r-agent.com/'],
    ['u9385W-K317675N','https://directscout.recruit.co.jp/'],
    ['d15277F-Q498798o','https://www.9e-career.com/'],
    ['J15202R-z499062V','https://my-vision.co.jp/'],
  ]);
  function replaceExpiredOffer(a) {
    let url;
    try { url = new URL(a.href); } catch (_) { return; }
    if (url.origin !== 'https://t.afi-b.com' || url.pathname !== '/visit.php' || url.searchParams.get('p') !== '3919027v') return;
    const official = expiredOfficial.get(url.searchParams.get('a'));
    if (!official) return;
    a.href = official;
    a.removeAttribute('data-program');
    a.removeAttribute('data-network');
    a.rel = 'noopener noreferrer';
    a.title = '公式サイト（アフィリエイト報酬の対象外）';
    const label = document.createElement('small');
    label.textContent = '（公式サイト）';
    label.style.fontSize = '0.78em';
    const title = a.querySelector('b,strong');
    if (title) title.appendChild(label); else a.appendChild(label);
  }
  function scan() {
    document.querySelectorAll('a').forEach(a=>{
      replaceExpiredOffer(a);
      carryAttributionToArticle(a);
      decorate(a);
      if (!placementObserver || !measuredPlacements.has(explicitPlacement(a)) || observedLinks.has(a) || !affiliate(a)) return;
      observedLinks.add(a);
      placementObserver.observe(a);
    });
  }
  function recordClick(a, info) {
    decorate(a);
    recordPlacement(a, info);
    const id = ctaId(a);
    const link = measuredPlacements.has(id) ? {link_id:id} : {};
    event('affiliate_click',{network:info.network,program_id:info.program,cta_id:id,transport_type:'beacon',...link});
  }
  scan();
  new MutationObserver(scan).observe(document.body,{childList:true,subtree:true});
  if (page === 'inshoku-shift-check' || page === 'inshoku-shift-consult') {
    const resultContext = page === 'inshoku-shift-check' && params.get('area') === 'osaka' ? {cta_id:'osakaShiftFoods'} : undefined;
    document.addEventListener('shift-calculated', () => event('shift_calculator_complete',resultContext), { once:true });
  }
  if (page === 'inshoku-working-hours') {
    document.addEventListener('first-year-pay-calculated', () => event('first_year_pay_calculator_complete'), { once:true });
  }
  if (page === 'careerconsultation') {
    document.addEventListener('career-consultation-memo-copied', () => event('career_consultation_memo_copy'), { once:true });
  }
  if (page === 'inshoku-interview-schedule') {
    const copiedTemplates = new Set();
    document.addEventListener('restaurant-interview-template-copied', ({ detail }) => {
      if (!['shiftPending', 'candidatesReady'].includes(detail) || copiedTemplates.has(detail)) return;
      copiedTemplates.add(detail);
      event('restaurant_interview_template_copy', { cta_id:detail, link_id:detail });
    });
  }
  if (page === 'michi') {
    document.addEventListener('michi-started', () => event('michi_start'), {once:true});
    document.addEventListener('michi-result-shown', () => event('michi_result'), {once:true});
  }
  let started = false;
  document.addEventListener('click',function(e){
    if (page === 'michi') {
      const action = e.target.closest('#openChat, #entryQuiz');
      if (action) event('michi_entry_choice', { cta_id:action.id === 'openChat' ? 'michiEntryChat' : 'michiEntryQuiz', transport_type:'beacon' });
    }
    if (e.target.closest('#quiz .opt')) {
      if (!started) {event('quiz_start'); started = true;}
      event('quiz_step',{step_number:parseInt((document.querySelector('.q-step') || {}).textContent?.match(/\d+/)?.[0] || '0',10)});
    }
    if (e.target.closest('.restart')) started = false;
    const a = e.target.closest('a'); if (!a) return;
    const info = affiliate(a);
    if (info) recordClick(a, info);
    else if (page === 'sanjudai' && a.origin === location.origin && a.pathname === ROOT + 'careerconsultation.html' && a.hash === '#karinavi') {
      event('quiz_offer_guide_click',{destination_id:'careerconsultation',transport_type:'beacon'});
    } else if (page === 'inshoku-shift-check' && a.dataset.cta === 'shiftShareX' &&
      a.origin === 'https://x.com' && a.pathname === '/intent/tweet') event('share_open',{platform:'x',transport_type:'beacon'});
    else if (a.origin === location.origin && /\.html$/.test(a.pathname)) {
      const id = clean(a.dataset.cta, 'navigation');
      const destination = articleId(a.pathname.split('/').pop().replace(/\.html$/, ''));
      const measuredPage = homeMeasuredNavigation.get(id);
      const link = page === 'index' && measuredPage && a.pathname === ROOT + measuredPage + '.html' ? { link_id: id } : {};
      event('internal_click', { destination_id: destination, cta_id: id, ...link });
    }
    else if (a.origin === location.origin && a.pathname === ROOT && a.hash === '#itk-quick-title') event('internal_click',{destination_id:'index',cta_id:clean(a.dataset.cta,'navigation'),transport_type:'beacon'});
  },true);
  document.addEventListener('auxclick',function(e){if(e.button!==1)return;const a=e.target.closest('a');if(!a)return;const info=affiliate(a);if(info)recordClick(a, info);},true);
  const result=document.getElementById('result');
  let completed=false;
  if(result)new MutationObserver(function(){
    const shown=result.classList.contains('show');
    if(shown&&!completed){event('quiz_complete');completed=true;scan();}
    if(!shown)completed=false;
  }).observe(result,{attributes:true,attributeFilter:['class']});
  document.querySelectorAll('[data-analytics-toggle]').forEach(function(button){
    button.textContent=disabled?'アクセス解析を有効にする':'アクセス解析を停止する';
    button.addEventListener('click',function(){
      try {localStorage.setItem(OPT,disabled?'0':'1');sessionStorage.removeItem(KEY);}catch(_){}
      window['ga-disable-'+MID]=true; location.reload();
    });
  });
})();

/* Load site banner placements separately; analytics behavior above is unchanged. */
(function(){
  const src=document.currentScript?.src;
  if(!src || location.hostname!=='novacore-lab.github.io' ||
      !location.pathname.startsWith('/tenshoku-shindan/')) return;
  const s=document.createElement('script');
  s.src=new URL('./affiliate-banners.js?v=20261227-route',src).href;
  document.head.append(s);
})();
