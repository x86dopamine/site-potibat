/* =============================================================
   FRC 9048 POTIBAT — SCRIPT PRINCIPAL
   JavaScript puro (vanilla), sem dependências externas.
============================================================= */

// Mantém o conteúdo visível sem JavaScript e ativa as entradas apenas quando há suporte.
document.documentElement.classList.add('motion-enabled');

document.addEventListener('DOMContentLoaded', () => {

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* -----------------------------------------------------------
     0. FUNDO EM VÍDEO DA HERO
     Sorteia o primeiro clipe a cada visita e alterna as duas
     camadas com crossfade, mantendo apenas uma em reprodução.
  ----------------------------------------------------------- */
  const hero = document.getElementById('home');
  const heroVideos = Array.from(document.querySelectorAll('[data-hero-video]'));
  const heroVideoSources = [
    {
      src: 'assets/videos/robot-alpha-dogs.mp4',
      id: 'alpha-dogs',
    },
    {
      src: 'assets/videos/robot-orbit.mp4',
      id: 'orbit',
    },
  ];

  if (hero && heroVideos.length === heroVideoSources.length) {
    let lastStartingVideoId = null;

    try {
      lastStartingVideoId = window.sessionStorage.getItem('potibat-last-hero-video');
    } catch {
      // Mantém o sorteio funcionando mesmo se o armazenamento estiver indisponível.
    }

    const availableStartingVideos = heroVideoSources.filter(
      (source) => source.id !== lastStartingVideoId
    );
    const startingVideo = availableStartingVideos[
      Math.floor(Math.random() * availableStartingVideos.length)
    ] || heroVideoSources[0];
    const orderedSources = [
      startingVideo,
      ...heroVideoSources.filter((source) => source.id !== startingVideo.id),
    ];

    try {
      window.sessionStorage.setItem('potibat-last-hero-video', startingVideo.id);
    } catch {
      // O vídeo continua funcionando sem memorizar a escolha anterior.
    }

    const CROSSFADE_SECONDS = 1.4;
    const CROSSFADE_DURATION = 1400;
    let activeVideoIndex = 0;
    let isCrossfading = false;
    let heroIsVisible = true;

    heroVideos.forEach((video, index) => {
      video.src = orderedSources[index].src;
      video.dataset.videoId = orderedSources[index].id;
      video.muted = true;
      video.defaultMuted = true;
    });

    const activeVideo = heroVideos[activeVideoIndex];
    activeVideo.classList.add('is-active');
    hero.dataset.activeVideo = activeVideo.dataset.videoId;

    function playActiveVideo() {
      if (document.hidden || !heroIsVisible) return;
      heroVideos[activeVideoIndex].play().catch(() => {
        // O primeiro quadro permanece visível se o navegador bloquear o autoplay.
      });
    }

    function crossfadeToNextVideo() {
      if (isCrossfading) return;
      isCrossfading = true;

      const previousIndex = activeVideoIndex;
      const nextIndex = (activeVideoIndex + 1) % heroVideos.length;
      const previousVideo = heroVideos[previousIndex];
      const nextVideo = heroVideos[nextIndex];

      nextVideo.currentTime = 0;
      nextVideo.play()
        .then(() => {
          nextVideo.classList.add('is-active');
          previousVideo.classList.remove('is-active');
          activeVideoIndex = nextIndex;
          hero.dataset.activeVideo = nextVideo.dataset.videoId;

          window.setTimeout(() => {
            previousVideo.pause();
            previousVideo.currentTime = 0;
            isCrossfading = false;
          }, CROSSFADE_DURATION);
        })
        .catch(() => {
          isCrossfading = false;
        });
    }

    heroVideos.forEach((video, index) => {
      video.addEventListener('timeupdate', () => {
        const remainingTime = video.duration - video.currentTime;
        if (index === activeVideoIndex && remainingTime <= CROSSFADE_SECONDS) {
          crossfadeToNextVideo();
        }
      });

      video.addEventListener('ended', () => {
        if (index === activeVideoIndex) crossfadeToNextVideo();
      });
    });

    activeVideo.addEventListener('loadeddata', () => {
      playActiveVideo();
      heroVideos[1].preload = 'auto';
      heroVideos[1].load();
    }, { once: true });

    if ('IntersectionObserver' in window) {
      const heroVideoObserver = new IntersectionObserver(([entry]) => {
        heroIsVisible = entry.isIntersecting;
        if (heroIsVisible) {
          playActiveVideo();
        } else {
          heroVideos.forEach((video) => video.pause());
        }
      }, { threshold: 0.05 });

      heroVideoObserver.observe(hero);
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        heroVideos.forEach((video) => video.pause());
      } else {
        playActiveVideo();
      }
    });

    activeVideo.load();
  }

  /* -----------------------------------------------------------
     1. MENU MOBILE (hambúrguer)
  ----------------------------------------------------------- */
  const menuToggle = document.getElementById('menu-toggle');
  const mobileNav = document.getElementById('mobile-nav');

  function setMobileMenu(isOpen) {
    mobileNav.classList.toggle('open', isOpen);
    menuToggle.setAttribute('aria-expanded', String(isOpen));
    menuToggle.setAttribute('aria-label', isOpen ? 'Fechar menu' : 'Abrir menu');
    mobileNav.setAttribute('aria-hidden', String(!isOpen));
    mobileNav.toggleAttribute('inert', !isOpen);
    // Trava o scroll do body enquanto o menu mobile está aberto
    document.body.style.overflow = isOpen ? 'hidden' : '';
  }

  function toggleMobileMenu() {
    setMobileMenu(!mobileNav.classList.contains('open'));
  }

  setMobileMenu(false);
  menuToggle.addEventListener('click', toggleMobileMenu);

  // Fecha o menu mobile automaticamente ao clicar em um link
  mobileNav.querySelectorAll('.nav-link').forEach((link) => {
    link.addEventListener('click', () => {
      if (mobileNav.classList.contains('open')) {
        setMobileMenu(false);
      }
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && mobileNav.classList.contains('open')) {
      setMobileMenu(false);
      menuToggle.focus();
    }
  });

  /* -----------------------------------------------------------
     2. CABEÇALHO COM EFEITO AO ROLAR A PÁGINA
     Adiciona a classe "scrolled" quando o usuário desce a página,
     ativando o fundo com blur definido no CSS.
  ----------------------------------------------------------- */
  const header = document.getElementById('site-header');
  const SCROLL_THRESHOLD = 40; // pixels rolados antes de ativar o efeito
  let headerFrameRequested = false;

  function handleHeaderScroll() {
    if (headerFrameRequested) return;

    headerFrameRequested = true;
    window.requestAnimationFrame(() => {
      header.classList.toggle('scrolled', window.scrollY > SCROLL_THRESHOLD);
      headerFrameRequested = false;
    });
  }

  window.addEventListener('scroll', handleHeaderScroll, { passive: true });
  handleHeaderScroll(); // executa uma vez ao carregar, caso a página já inicie rolada

  /* -----------------------------------------------------------
     3. LINK ATIVO NA NAVEGAÇÃO CONFORME A SEÇÃO VISÍVEL
     Calcula a seção pela ordem real da página para evitar saltos
     quando mais de uma seção cruza a viewport ao mesmo tempo.
  ----------------------------------------------------------- */
  const sections = Array.from(document.querySelectorAll('main section[id]'));
  const navLinks = document.querySelectorAll('.nav-link');
  const sectionNavAliases = {};
  let navigationFrameRequested = false;

  function setActiveLink(id) {
    navLinks.forEach((link) => {
      const isMatch = link.getAttribute('href') === `#${id}`;
      link.classList.toggle('active', isMatch);
    });
  }

  function updateActiveNavigation() {
    if (navigationFrameRequested) return;

    navigationFrameRequested = true;
    window.requestAnimationFrame(() => {
      const focusLine = header.offsetHeight + Math.min(window.innerHeight * 0.32, 240);
      let activeSectionId = sections[0]?.id || 'home';

      sections.forEach((section) => {
        if (section.getBoundingClientRect().top <= focusLine) {
          activeSectionId = sectionNavAliases[section.id] || section.id;
        }
      });

      const reachedPageEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      if (reachedPageEnd) activeSectionId = 'patrocinadores';

      setActiveLink(activeSectionId);
      navigationFrameRequested = false;
    });
  }

  window.addEventListener('scroll', updateActiveNavigation, { passive: true });
  window.addEventListener('resize', updateActiveNavigation);
  updateActiveNavigation();

  /* -----------------------------------------------------------
     4. ANIMAÇÃO DE REVELAÇÃO AO ROLAR (scroll reveal)
     Elementos com a classe ".reveal" ganham a classe
     ".is-visible" assim que entram na viewport, disparando a
     transição de opacidade/translação definida no CSS.
  ----------------------------------------------------------- */
  // Inclui o rodapé no mesmo sistema de movimento sem alterar o HTML ou o layout.
  document.querySelectorAll('.footer-inner > *, .footer-bottom').forEach((element, index) => {
    element.classList.add('reveal');
    element.style.setProperty('--reveal-delay', `${Math.min(index * 55, 165)}ms`);
  });

  // Pequenos atrasos em grids criam uma sequência natural, limitada a 140 ms.
  document.querySelectorAll('.impact-grid, .robots-grid').forEach((grid) => {
    grid.querySelectorAll(':scope > .reveal').forEach((element, index) => {
      element.style.setProperty('--reveal-delay', `${(index % 3) * 70}ms`);
    });
  });

  document.querySelectorAll('.section > .container').forEach((container) => {
    Array.from(container.children)
      .filter((element) => element.classList.contains('reveal'))
      .forEach((element, index) => {
        element.style.setProperty('--reveal-delay', `${Math.min(index * 55, 110)}ms`);
      });
  });

  const revealElements = document.querySelectorAll('.reveal');

  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    revealElements.forEach((element) => element.classList.add('is-visible'));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            // Após revelar, para de observar (a animação acontece uma única vez)
            observer.unobserve(entry.target);
          }
        });
      },
      {
        rootMargin: '0px 0px -8% 0px',
        threshold: 0.12,
      }
    );

    revealElements.forEach((element) => revealObserver.observe(element));
  }

  /* -----------------------------------------------------------
     5. MICROINTERAÇÃO DE PRESSÃO NOS BOTÕES
     A onda usa apenas um pseudo-elemento e não cria nós extras.
  ----------------------------------------------------------- */
  if (!prefersReducedMotion) {
    document.querySelectorAll('.btn').forEach((button) => {
      button.addEventListener('pointerdown', (event) => {
        const bounds = button.getBoundingClientRect();
        button.style.setProperty('--press-x', `${event.clientX - bounds.left}px`);
        button.style.setProperty('--press-y', `${event.clientY - bounds.top}px`);
        button.classList.remove('is-pressing');
        // Reinicia a animação para cliques consecutivos no mesmo botão.
        void button.offsetWidth;
        button.classList.add('is-pressing');
      });

      button.addEventListener('animationend', () => {
        button.classList.remove('is-pressing');
      });
    });
  }

  /* -----------------------------------------------------------
     6. DETALHES DOS PROJETOS
     Configura os dialogs dos projetos, carrega as imagens somente
     sob demanda e permite trocar a foto em destaque.
  ----------------------------------------------------------- */
  const projectDialogs = document.querySelectorAll('.project-dialog[id$="-dialog"]');

  projectDialogs.forEach((projectDialog) => {
    const projectKey = projectDialog.id.replace(/-dialog$/, '');
    const projectOpenButtons = document.querySelectorAll(`[data-open-project="${projectKey}"]`);
    if (projectOpenButtons.length === 0) return;

    const projectCloseButton = projectDialog.querySelector('[data-close-project]');
    const projectFeaturedImage = projectDialog.querySelector('[data-project-featured]');
    const projectFeaturedCaption = projectDialog.querySelector('[data-project-caption]');
    const projectGalleryItems = Array.from(projectDialog.querySelectorAll('[data-project-gallery-src]'));
    const projectDialogScroll = projectDialog.querySelector('.project-dialog-scroll');
    let projectLastFocusedElement = null;
    let gallerySwapTimeout = null;

    function revealProjectImage(image) {
      const markAsLoaded = () => image.classList.add('is-loaded');

      if (image.complete && image.naturalWidth > 0) {
        markAsLoaded();
      } else {
        image.addEventListener('load', markAsLoaded, { once: true });
      }
    }

    function hydrateProjectImages() {
      projectDialog.querySelectorAll('img[data-src]').forEach((image) => {
        image.src = image.dataset.src;
        image.removeAttribute('data-src');

        if (image === projectFeaturedImage) {
          if (image.dataset.projectFit) {
            image.style.objectFit = image.dataset.projectFit;
          }
          revealProjectImage(image);
        }
      });

      const initialSource = projectFeaturedImage?.getAttribute('src');
      projectGalleryItems.forEach((item) => {
        item.classList.toggle('is-active', item.dataset.projectGallerySrc === initialSource);
      });
    }

    function openProjectDialog(event) {
      projectLastFocusedElement = event.currentTarget;
      hydrateProjectImages();

      if (!projectDialog.open) {
        projectDialog.showModal();
      }

      document.body.style.overflow = 'hidden';
    }

    function closeProjectDialog() {
      if (projectDialog.open) {
        projectDialog.close();
      }
    }

    function selectProjectImage(item) {
      const nextSource = item.dataset.projectGallerySrc;
      if (!projectFeaturedImage || !nextSource || projectFeaturedImage.getAttribute('src') === nextSource) return;

      window.clearTimeout(gallerySwapTimeout);
      projectFeaturedImage.classList.add('is-switching');

      const swapImage = () => {
        projectFeaturedImage.classList.remove('is-loaded');
        projectFeaturedImage.src = nextSource;
        projectFeaturedImage.alt = item.dataset.projectGalleryAlt;
        projectFeaturedImage.style.objectFit = item.dataset.projectGalleryFit || '';
        if (projectFeaturedCaption) {
          projectFeaturedCaption.textContent = item.dataset.projectGalleryCaption;
        }
        revealProjectImage(projectFeaturedImage);

        projectGalleryItems.forEach((galleryItem) => {
          galleryItem.classList.toggle('is-active', galleryItem === item);
        });

        projectFeaturedImage.classList.remove('is-switching');
        projectDialogScroll?.scrollTo({
          top: 0,
          behavior: prefersReducedMotion ? 'auto' : 'smooth',
        });
      };

      if (prefersReducedMotion) {
        swapImage();
      } else {
        gallerySwapTimeout = window.setTimeout(swapImage, 180);
      }
    }

    projectOpenButtons.forEach((button) => {
      button.addEventListener('click', openProjectDialog);
    });

    projectCloseButton?.addEventListener('click', closeProjectDialog);

    projectDialog.addEventListener('click', (event) => {
      if (event.target === projectDialog) closeProjectDialog();
    });

    projectDialog.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeProjectDialog();
      }
    });

    projectDialog.addEventListener('close', () => {
      document.body.style.overflow = '';
      projectLastFocusedElement?.focus();
    });

    projectGalleryItems.forEach((item) => {
      item.addEventListener('click', () => selectProjectImage(item));
    });
  });

  /* -----------------------------------------------------------
     7. POTI TRANSFORMA / PONTOS DE COLETA
     Exibe todos os pontos no mapa, usa a localização apenas no
     navegador e calcula o destino mais próximo pela malha viária.
  ----------------------------------------------------------- */
  const collectionSection = document.getElementById('pontos-coleta');
  const collectionMapElement = document.getElementById('collection-map');
  const collectionMapShell = collectionMapElement?.closest('.collection-map-shell');
  const collectionMapFallback = document.querySelector('[data-collection-map-fallback]');
  const collectionStatus = document.querySelector('[data-collection-status]');
  const collectionRouteSummary = document.querySelector('[data-route-summary]');
  const collectionLocationButton = document.querySelector('[data-find-collection]');
  const collectionEntryButtons = document.querySelectorAll('[data-collection-entry]');
  const collectionPointsContainer = document.querySelector('[data-collection-points]');
  const founderRegionMapButton = document.querySelector('[data-select-founder-region]');
  const representativeMapButtons = document.querySelectorAll('[data-select-representative]');

  const collectionPoints = [
    {
      id: 'sao-goncalo',
      name: 'SESI Escola São Gonçalo do Amarante',
      address: 'Av. Bacharel Tomaz Landim, 351 — Igapó, São Gonçalo do Amarante/RN',
      latitude: -5.7783792,
      longitude: -35.2505322,
      markerType: 'sesi',
    },
    {
      id: 'mossoro',
      name: 'SESI Escola Mossoró',
      address: 'R. Benjamin Constant, 65 — Doze Anos, Mossoró/RN',
      latitude: -5.189509,
      longitude: -37.348861,
      markerType: 'sesi',
    },
    {
      id: 'macau',
      name: 'SESI Escola Macau',
      address: 'Rua Augusto Severo, 187 — Centro, Macau/RN',
      latitude: -5.1175164,
      longitude: -36.632219,
      markerType: 'sesi',
    },
    {
      id: 'ibis-natal',
      name: 'ibis Natal',
      address: 'Av. Lima e Silva, 1921 — Lagoa Nova, Natal/RN',
      latitude: -5.825309,
      longitude: -35.211048,
      markerType: 'inclusao',
    },
    {
      id: 'tabua-de-carne-ponta-negra',
      name: 'Tábua de Carne — Ponta Negra',
      address: 'Av. Eng. Roberto Freire, 2396 — Capim Macio, Natal/RN — CEP 59090-000',
      latitude: -5.86236,
      longitude: -35.19097,
      markerType: 'inclusao',
    },
    {
      id: 'mare-mansa-ponta-negra',
      name: 'Maré Mansa — Ponta Negra',
      address: 'R. Altemar Dutra, 2–24 — Ponta Negra, Natal/RN — CEP 59090-177',
      latitude: -5.878323578456,
      longitude: -35.174980076403,
      markerType: 'inclusao',
    },
    {
      id: 'natal-shopping',
      name: 'Natal Shopping',
      address: 'Av. Sen. Salgado Filho, 2234 — Candelária, Natal/RN — CEP 59064-900',
      latitude: -5.842024,
      longitude: -35.2116607,
      markerType: 'inclusao',
    },
    {
      id: 'imperial-massas',
      name: 'Padaria Imperial Massas',
      address: 'R. Adolfo Gordo, 2315 — Cidade da Esperança, Natal/RN — CEP 59070-100',
      latitude: -5.827470992611,
      longitude: -35.234979975612,
      markerType: 'inclusao',
    },
    {
      id: 'suvag-rn',
      name: 'SUVAG RN — Centro de Saúde Auditiva',
      address: 'Av. Lima e Silva, 966 — Nossa Senhora de Nazaré, Natal/RN — CEP 59062-300',
      latitude: -5.8156303,
      longitude: -35.2360992,
      markerType: 'inclusao',
    },
    {
      id: 'liga-contra-o-cancer',
      name: 'Liga Contra o Câncer',
      address: 'R. Alípio Bandeira, 71A — Quintas, Natal/RN — CEP 59035-055',
      latitude: -5.798596090543,
      longitude: -35.234768332557,
      markerType: 'inclusao',
    },
    {
      id: 'apae-natal',
      name: 'APAE Natal',
      address: 'R. dos Potiguares — Dix-Sept Rosado, Natal/RN — CEP 59054-280',
      latitude: -5.8149,
      longitude: -35.2239,
      markerType: 'inclusao',
    },
    {
      id: 'super-show-alto-alvorada',
      name: 'Super Show Alto Alvorada',
      address: 'R. Vale do Sol, 304 — Pajuçara, Natal/RN — CEP 59122-500',
      latitude: -5.749727,
      longitude: -35.237938,
      markerType: 'inclusao',
    },
    {
      id: 'creche-anjinhos-do-saber',
      name: 'Creche Escola Anjinhos do Saber',
      address: 'R. Rio Salgado, 1–57 — Redinha, Natal/RN — CEP 59122-490',
      latitude: -5.7503,
      longitude: -35.23119,
      markerType: 'inclusao',
    },
    {
      id: 'supermercado-avelino',
      name: 'Supermercado Avelino',
      address: 'R. Serra do Araguaia, 1070 — Soledade, Natal/RN — CEP 59127-060',
      latitude: -5.7508023,
      longitude: -35.2488552,
      markerType: 'inclusao',
    },
    {
      id: 'bom-dia-santa-catarina',
      name: 'Bom Dia Supermercado Santa Catarina',
      address: 'Av. Senhor do Bonfim, 5229 — Potengi, Natal/RN',
      latitude: -5.749498003046,
      longitude: -35.256534039628,
      markerType: 'inclusao',
    },
    {
      id: 'cantinho-do-sabor',
      name: 'O Cantinho do Sabor',
      address: 'Av. Itapetinga, 960 — Potengi, Natal/RN',
      latitude: -5.7484091,
      longitude: -35.2456128,
      markerType: 'inclusao',
    },
    {
      id: 'delicada-outlet',
      name: 'Delicada Outlet',
      address: 'Av. Gov. Antônio de Melo e Souza, 2039 — Pajuçara, Natal/RN',
      latitude: -5.745187609338,
      longitude: -35.24346556293,
      markerType: 'inclusao',
    },
    {
      id: 'conveniencia-por-do-sol',
      name: 'Conveniência Pôr do Sol',
      address: 'Av. Pres. Café Filho — Praia do Meio, Natal/RN — CEP 59010-000',
      latitude: -5.778770991818,
      longitude: -35.193716566517,
      markerType: 'inclusao',
    },
    {
      id: 'dna-center-cidade-alta',
      name: 'DNA Center Cidade Alta',
      address: 'R. Mossoró, 717 — Petrópolis, Natal/RN — CEP 59020-090',
      latitude: -5.78666307052,
      longitude: -35.202497905122,
      markerType: 'inclusao',
    },
    {
      id: 'trocao-lagoa-seca',
      name: 'Trocão — Manutenção Preventiva Lagoa Seca',
      address: 'Av. Prudente de Morais, 2828 — Lagoa Seca, Natal/RN — CEP 59022-400',
      latitude: -5.8072,
      longitude: -35.2087,
      markerType: 'inclusao',
    },
    {
      id: 'espaco-sonhar-t-pendencias',
      name: 'Espaço Sonhar-T',
      address: 'R. Domingos Praxedes, 185A — Centro, Pendências/RN',
      latitude: -5.2573,
      longitude: -36.7212,
      markerType: 'inclusao',
    },
    {
      id: 'auri-autopecas-coronel-estevam',
      name: 'Auri Auto Peças — Av. Coronel Estevam',
      address: 'Av. Coronel Estevam, 3500 — Nossa Senhora de Nazaré, Natal/RN',
      latitude: -5.8161577,
      longitude: -35.232106,
      markerType: 'inclusao',
    },
    {
      id: 'farmacia-trabalhadores-l26',
      name: 'Farmácia dos Trabalhadores — L26',
      address: 'Av. da Chegança, 3055 — Lagoa Azul, Natal/RN',
      latitude: -5.735013,
      longitude: -35.262573,
      markerType: 'inclusao',
    },
    {
      id: 'upa-cidade-esperanca',
      name: 'UPA Cidade da Esperança',
      address: 'Av. Paraíba, s/n — Cidade da Esperança, Natal/RN',
      latitude: -5.8243098,
      longitude: -35.235557,
      markerType: 'inclusao',
    },
    {
      id: 'paroquia-jesus-bom-pastor',
      name: 'Paróquia Jesus Bom Pastor',
      address: 'Av. Bom Pastor, 1186 — Bom Pastor, Natal/RN',
      latitude: -5.8087,
      longitude: -35.2356,
      markerType: 'inclusao',
    },
    {
      id: 'sf-studio',
      name: 'SF Studio (SFT Studio Funcional Trainer)',
      address: 'R. Manoel de Castro, 62 — Natal/RN',
      latitude: -5.8296182,
      longitude: -35.2353707,
      markerType: 'inclusao',
    },
    {
      id: 'casa-norte-atacado-varejo',
      name: 'Casa Norte Atacado e Varejo',
      address: 'Av. Interventor Mário Câmara, 1815 — Dix-Sept Rosado, Natal/RN',
      latitude: -5.81168,
      longitude: -35.2261,
      markerType: 'inclusao',
    },
    {
      id: 'farmacia-trabalhadores-l17',
      name: 'Farmácia dos Trabalhadores — L17',
      address: 'R. Industrial José de Brito, 546 — São Sebastião, Nova Cruz/RN',
      latitude: -6.481586,
      longitude: -35.432995,
      markerType: 'inclusao',
    },
    {
      id: 'farmacia-trabalhadores-l12',
      name: 'Farmácia dos Trabalhadores — L12',
      address: 'Av. Ayrton Senna, 1967 — Nova Parnamirim, Parnamirim/RN',
      latitude: -5.8838,
      longitude: -35.2084,
      markerType: 'inclusao',
    },
    {
      id: 'farmacia-trabalhadores-l11',
      name: 'Farmácia dos Trabalhadores — L11',
      address: 'Av. Rio Doce, 1017 — Nossa Senhora da Apresentação, Natal/RN',
      latitude: -5.7417348,
      longitude: -35.2545708,
      markerType: 'inclusao',
    },
    {
      id: 'farmacia-trabalhadores-l56',
      name: 'Farmácia dos Trabalhadores — L56',
      address: 'Rod. RN-160, 35 — Centro, Extremoz/RN',
      latitude: -5.705,
      longitude: -35.3,
      markerType: 'inclusao',
    },
    {
      id: 'infante-escola',
      name: 'Infante Escola',
      address: 'R. Miguel Matias, 6 — Nova Parnamirim, Parnamirim/RN',
      latitude: -5.8785,
      longitude: -35.2148,
      markerType: 'inclusao',
    },
    {
      id: 'seu-carlos',
      name: 'Seu Carlos — Lanchonete',
      address: 'R. Prof. Boanerges Soares, 51 — Pitimbu, Natal/RN',
      latitude: -5.8713364,
      longitude: -35.2212754,
      markerType: 'inclusao',
    },
    {
      id: 'viva-shopping-center',
      name: 'Viva Shopping Center',
      address: 'Nova Parnamirim, Parnamirim/RN',
      latitude: -5.87971,
      longitude: -35.21652,
      markerType: 'inclusao',
    },
    {
      id: 'auri-autopecas-ayrton-senna',
      name: 'Auri Auto Peças — Av. Ayrton Senna',
      address: 'Av. Ayrton Senna, 3347 — Capim Macio, Natal/RN — CEP 59080-100',
      latitude: -5.8771875,
      longitude: -35.2021875,
      markerType: 'inclusao',
    },
    {
      id: 'miranda-computacoes',
      name: 'Miranda Computações',
      address: 'Av. Prudente de Morais, 2164 — Lagoa Seca, Natal/RN',
      latitude: -5.8023125,
      longitude: -35.2070625,
      markerType: 'inclusao',
    },
    {
      id: 'prime-salgaderia',
      name: 'Prime Salgaderia',
      address: 'Av. das Alagoas, 67 — Natal/RN',
      latitude: -5.8604,
      longitude: -35.2078,
      markerType: 'inclusao',
    },
    {
      id: 'paroquia-santa-rita-impossiveis',
      name: 'Paróquia de Santa Rita de Cássia dos Impossíveis',
      address: 'R. Praia de Itamaracá, 18 — Ponta Negra, Natal/RN',
      latitude: -5.884,
      longitude: -35.179,
      markerType: 'inclusao',
    },
    {
      id: 'automec-cidade-esperanca',
      name: 'Automec',
      address: 'Av. Brasil, 400 — Cidade da Esperança, Natal/RN',
      latitude: -5.8207,
      longitude: -35.2392,
      markerType: 'inclusao',
    },
    {
      id: 'nacional-veiculos',
      name: 'Nacional Veículos',
      address: 'Av. Eng. Roberto Freire, 1628 — Capim Macio, Natal/RN',
      latitude: -5.853569,
      longitude: -35.201499,
      markerType: 'inclusao',
    },
    {
      id: 'residencia-biarritz',
      name: 'Residência Biarritz',
      address: 'R. Demócrito de Souza Paiva, 818 — Lagoa Nova, Natal/RN',
      latitude: -5.811,
      longitude: -35.208,
      markerType: 'inclusao',
    },
    {
      id: 'agora-educacao-integral',
      name: 'Ágora Educação Integral',
      address: 'R. Tereza Campos, 2492 — Lagoa Nova, Natal/RN',
      latitude: -5.823135,
      longitude: -35.219177,
      markerType: 'inclusao',
    },
    {
      id: 'lanchonete-trt-21',
      name: 'Lanchonete TRT 21',
      address: 'Av. Cap. Mor Gouveia, 1738 — Lagoa Nova, Natal/RN',
      latitude: -5.8156,
      longitude: -35.2179,
      markerType: 'inclusao',
    },
    {
      id: 'ferreira-costa-natal',
      name: 'Ferreira Costa Natal',
      address: 'Av. Engenheiro Roberto Freire, 142 — Capim Macio, Natal/RN — CEP 59078-600',
      latitude: -5.8504072,
      longitude: -35.2072215,
      markerType: 'inclusao',
    },
  ];

  const regionalRepresentatives = [
    {
      id: 'paratech-norte',
      name: 'ParaTech',
      region: 'Norte',
      city: 'Belém/PA',
      latitude: -4.7,
      longitude: -61.2,
      markerType: 'north',
      teams: [
        { program: 'FTC', number: '22978', name: 'ParaTech FTC', logoKey: 'paratech-ftc-22978', url: 'https://ftc-events.firstinspires.org/team/22978' },
        { program: 'FRC', number: '9302', name: 'ParaTech FRC', logoKey: 'paratech-frc-9302', url: 'https://frc-events.firstinspires.org/team/9302' },
      ],
    },
    {
      id: 'trail-blazers-sul',
      name: 'The Brazilian Trail Blazers',
      region: 'Sul',
      city: 'Gravataí/RS',
      latitude: -28,
      longitude: -51.5,
      markerType: 'south',
      teams: [
        { program: 'FRC', number: '1772', name: 'The Brazilian Trail Blazers', logoKey: 'trailblazers-frc-1772', url: 'https://frc-events.firstinspires.org/team/1772' },
      ],
    },
    {
      id: 'tucanus-sudeste',
      name: 'Tucanus',
      region: 'Sudeste',
      city: 'Nova Friburgo/RJ',
      latitude: -20.2,
      longitude: -45.8,
      markerType: 'southeast',
      teams: [
        { program: 'FRC', number: '9050', name: 'Tucanus', logoKey: 'tucanus-frc-9050', url: 'https://frc-events.firstinspires.org/team/9050' },
      ],
    },
  ];

  const representativeStatesByCode = {
    '11': { name: 'Rondônia', region: 'Norte', representative: 'ParaTech' },
    '12': { name: 'Acre', region: 'Norte', representative: 'ParaTech' },
    '13': { name: 'Amazonas', region: 'Norte', representative: 'ParaTech' },
    '14': { name: 'Roraima', region: 'Norte', representative: 'ParaTech' },
    '15': { name: 'Pará', region: 'Norte', representative: 'ParaTech' },
    '16': { name: 'Amapá', region: 'Norte', representative: 'ParaTech' },
    '17': { name: 'Tocantins', region: 'Norte', representative: 'ParaTech' },
    '21': { name: 'Maranhão', region: 'Nordeste' },
    '22': { name: 'Piauí', region: 'Nordeste' },
    '23': { name: 'Ceará', region: 'Nordeste' },
    '24': { name: 'Rio Grande do Norte', region: 'Nordeste' },
    '25': { name: 'Paraíba', region: 'Nordeste' },
    '26': { name: 'Pernambuco', region: 'Nordeste' },
    '27': { name: 'Alagoas', region: 'Nordeste' },
    '28': { name: 'Sergipe', region: 'Nordeste' },
    '29': { name: 'Bahia', region: 'Nordeste' },
    '31': { name: 'Minas Gerais', region: 'Sudeste', representative: 'Tucanus' },
    '32': { name: 'Espírito Santo', region: 'Sudeste', representative: 'Tucanus' },
    '33': { name: 'Rio de Janeiro', region: 'Sudeste', representative: 'Tucanus' },
    '35': { name: 'São Paulo', region: 'Sudeste', representative: 'Tucanus' },
    '41': { name: 'Paraná', region: 'Sul', representative: 'The Brazilian Trail Blazers' },
    '42': { name: 'Santa Catarina', region: 'Sul', representative: 'The Brazilian Trail Blazers' },
    '43': { name: 'Rio Grande do Sul', region: 'Sul', representative: 'The Brazilian Trail Blazers' },
  };

  const regionalTeamLogoSources = window.PotiTransformaTeamLogos || {};

  if (
    collectionSection &&
    collectionMapElement &&
    collectionLocationButton &&
    collectionPointsContainer
  ) {
    collectionPoints.forEach((point, index) => {
      if (document.querySelector(`[data-collection-card="${point.id}"]`)) return;

      const card = document.createElement('article');
      card.className = 'collection-point-card';
      card.dataset.collectionCard = point.id;

      const meta = document.createElement('div');
      meta.className = 'collection-point-meta';

      const rank = document.createElement('span');
      rank.dataset.pointRank = '';
      rank.textContent = `PONTO ${String(index + 1).padStart(2, '0')}`;

      const distance = document.createElement('span');
      distance.dataset.pointDistance = '';
      distance.textContent = 'Distância disponível após permitir a localização';
      meta.append(rank, distance);

      const title = document.createElement('h3');
      title.textContent = point.name;

      const address = document.createElement('address');
      address.textContent = point.address;

      const actions = document.createElement('div');
      actions.className = 'collection-point-actions';

      const selectButton = document.createElement('button');
      selectButton.type = 'button';
      selectButton.dataset.selectCollection = point.id;
      selectButton.textContent = 'Ver no mapa';

      const routeLink = document.createElement('a');
      routeLink.dataset.externalRoute = point.id;
      routeLink.href = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${point.latitude},${point.longitude}`)}`;
      routeLink.target = '_blank';
      routeLink.rel = 'noopener noreferrer';
      routeLink.textContent = 'Abrir rota ↗';

      actions.append(selectButton, routeLink);
      card.append(meta, title, address, actions);
      collectionPointsContainer.appendChild(card);
    });

    const collectionCards = Array.from(document.querySelectorAll('[data-collection-card]'));
    const collectionMarkers = new Map();
    const representativeMarkers = new Map();
    const representativeRegionColors = {
      Norte: '#49bfe8',
      Nordeste: '#e4202e',
      Sul: '#edae48',
      Sudeste: '#ed5a70',
    };
    let collectionMap = null;
    let founderMapMarker = null;
    let representativeRegionLayer = null;
    let representativeRegionRequest = null;
    let hasMapFocus = false;
    let collectionPointsAreVisible = false;
    let collectionRouteLayer = null;
    let brazilMaskLayer = null;
    let brazilOutlineLayer = null;
    let collectionUserMarker = null;
    let currentCollectionPosition = null;
    let routeRequestController = null;
    let isFindingCollectionPoint = false;

    function setCollectionStatus(message, state = 'idle') {
      collectionStatus.textContent = message;
      collectionStatus.dataset.state = state;
    }

    function formatCollectionDistance(distanceInMeters) {
      if (!Number.isFinite(distanceInMeters)) return 'Distância indisponível';
      if (distanceInMeters < 1000) return `${Math.round(distanceInMeters)} m`;

      return `${(distanceInMeters / 1000).toLocaleString('pt-BR', {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      })} km`;
    }

    function formatCollectionDuration(durationInSeconds) {
      const totalMinutes = Math.max(1, Math.round(durationInSeconds / 60));
      const hours = Math.floor(totalMinutes / 60);
      const minutes = totalMinutes % 60;

      if (hours === 0) return `${minutes} min`;
      return minutes === 0 ? `${hours} h` : `${hours} h ${minutes} min`;
    }

    function directDistanceInMeters(origin, destination) {
      const earthRadius = 6371000;
      const toRadians = (degrees) => degrees * (Math.PI / 180);
      const latitudeDelta = toRadians(destination.latitude - origin.latitude);
      const longitudeDelta = toRadians(destination.longitude - origin.longitude);
      const originLatitude = toRadians(origin.latitude);
      const destinationLatitude = toRadians(destination.latitude);
      const haversine =
        Math.sin(latitudeDelta / 2) ** 2 +
        Math.cos(originLatitude) *
          Math.cos(destinationLatitude) *
          Math.sin(longitudeDelta / 2) ** 2;

      return earthRadius * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
    }

    function getCollectionPoint(pointId) {
      return collectionPoints.find((point) => point.id === pointId);
    }

    function activateCollectionCard(pointId) {
      collectionCards.forEach((card) => {
        card.classList.toggle('is-active', card.dataset.collectionCard === pointId);
      });
    }

    function showMapFallbackError(message) {
      collectionMapFallback?.classList.add('is-error');
      const fallbackMessage = collectionMapFallback?.querySelector('p');
      if (fallbackMessage) fallbackMessage.textContent = message;
      collectionMapFallback?.querySelector('.collection-loader')?.remove();
    }

    function loadRepresentativeRegionLayer() {
      if (representativeRegionLayer && brazilMaskLayer && brazilOutlineLayer) return Promise.resolve(true);
      if (representativeRegionRequest) return representativeRegionRequest;

      const boundariesUrl = 'https://servicodados.ibge.gov.br/api/v3/malhas/paises/BR?formato=application/vnd.geo%2Bjson&qualidade=minima&intrarregiao=UF';
      representativeRegionRequest = fetch(boundariesUrl)
        .then((response) => {
          if (!response.ok) throw new Error('A malha do IBGE não respondeu.');
          return response.json();
        })
        .then((data) => {
          const allBrazilFeatures = data.features || [];
          const features = allBrazilFeatures.map((feature) => {
            const rawCode = feature.properties?.codarea ?? feature.id ?? '';
            const stateCode = String(rawCode).slice(-2).padStart(2, '0');
            const state = representativeStatesByCode[stateCode];
            if (!state) return null;

            return {
              ...feature,
              properties: {
                ...feature.properties,
                stateCode,
                stateName: state.name,
                regionName: state.region,
                representativeName: state.representative,
              },
            };
          }).filter(Boolean);

          const loadedRegions = new Set(features.map((feature) => feature.properties.regionName));
          if (
            features.length !== Object.keys(representativeStatesByCode).length ||
            allBrazilFeatures.length < 27 ||
            ['Norte', 'Nordeste', 'Sul', 'Sudeste'].some((region) => !loadedRegions.has(region))
          ) {
            throw new Error('A malha não retornou todas as regiões esperadas.');
          }

          const brazilExteriorRings = allBrazilFeatures.flatMap((feature) => {
            const geometry = feature.geometry;
            if (!geometry) return [];
            const polygons = geometry.type === 'Polygon'
              ? [geometry.coordinates]
              : geometry.type === 'MultiPolygon'
                ? geometry.coordinates
                : [];
            return polygons.map((polygon) => polygon[0]).filter(Boolean);
          });
          if (brazilExteriorRings.length < 27) {
            throw new Error('Os contornos completos do Brasil não foram recebidos.');
          }

          const worldRing = [[85, -180], [85, 180], [-85, 180], [-85, -180], [85, -180]];
          const maskRings = [worldRing, ...brazilExteriorRings].map((ring) =>
            ring.map(([longitude, latitude]) => [latitude, longitude])
          );
          brazilMaskLayer = window.L.polygon(maskRings, {
            stroke: false,
            fill: true,
            fillColor: '#111114',
            fillOpacity: 1,
            fillRule: 'evenodd',
            interactive: false,
            bubblingMouseEvents: false,
          }).addTo(collectionMap);
          brazilOutlineLayer = window.L.geoJSON(
            { type: 'FeatureCollection', features: allBrazilFeatures },
            {
              style: () => ({
                color: '#d8e0e1',
                weight: 0.8,
                opacity: 0.8,
                fill: false,
              }),
              interactive: false,
            }
          ).addTo(collectionMap);
          const brazilBounds = brazilOutlineLayer.getBounds();

          representativeRegionLayer = window.L.geoJSON(
            { type: 'FeatureCollection', features },
            {
              style: (feature) => ({
                color: '#f5f5f1',
                weight: 1.25,
                opacity: 0.88,
                fillColor: representativeRegionColors[feature.properties.regionName],
                fillOpacity: 0.62,
              }),
              onEachFeature: (feature, layer) => {
                const { regionName, representativeName, stateName } = feature.properties;
                const representativeText = representativeName
                  ? `<span>Representada por ${representativeName} no PotiTransforma</span>`
                  : '';
                layer.bindPopup(
                  `<div class="representative-popup"><strong>Região ${regionName}</strong><span>${stateName}</span>${representativeText}</div>`
                );
              },
            }
          );

          representativeRegionLayer.addTo(collectionMap);
          const northeastFeatures = features.filter((feature) => feature.properties.regionName === 'Nordeste');
          if (northeastFeatures.length) {
            const northeastBounds = window.L.geoJSON({
              type: 'FeatureCollection',
              features: northeastFeatures,
            }).getBounds();
            founderMapMarker?.setLatLng(northeastBounds.getCenter());
          }

          regionalRepresentatives.forEach((representative) => {
            const regionFeatures = features.filter(
              (feature) => feature.properties.regionName === representative.region
            );
            if (!regionFeatures.length) return;
            const regionBounds = window.L.geoJSON({ type: 'FeatureCollection', features: regionFeatures }).getBounds();
            representativeMarkers.get(representative.id)?.setLatLng(regionBounds.getCenter());
          });

          if (!hasMapFocus) {
            collectionMap.fitBounds(brazilBounds, {
              padding: [34, 34],
              maxZoom: 5,
              animate: !prefersReducedMotion,
            });
          }

          return true;
        })
        .catch((error) => {
          console.warn('A camada de regiões representadas não pôde ser carregada.', error);
          representativeRegionRequest = null;
          setCollectionStatus('Os contornos regionais não carregaram. Os pontos de coleta continuam disponíveis no mapa.', 'error');
          return false;
        });

      return representativeRegionRequest;
    }

    function initializeCollectionMap() {
      if (collectionMap) {
        window.setTimeout(() => collectionMap.invalidateSize(), 80);
        return true;
      }

      if (!window.L) {
        showMapFallbackError('O mapa não pôde ser carregado. Os endereços e os links de rota continuam disponíveis abaixo.');
        return false;
      }

      collectionMap = window.L.map(collectionMapElement, {
        scrollWheelZoom: false,
        zoomControl: true,
      });

      window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      }).addTo(collectionMap);

      const pointBounds = [];

      collectionPoints.forEach((point) => {
        const markerType = point.markerType === 'sesi' ? 'sesi' : 'inclusao';
        const markerLabel = `Ponto de coleta ${point.name}, POTIBAT equipe 9048`;
        const markerIcon = window.L.divIcon({
          className: '',
          html: `<span class="collection-map-marker collection-map-marker--${markerType}" role="img" aria-label="${markerLabel}"><img src="assets/logo-potibat.png" alt=""></span>`,
          iconSize: [48, 48],
          iconAnchor: [24, 24],
          popupAnchor: [0, -26],
        });
        const marker = window.L.marker([point.latitude, point.longitude], {
          icon: markerIcon,
          zIndexOffset: markerType === 'sesi' ? 300 : 0,
        })
          .bindPopup(`<strong>${point.name}</strong><span>${point.address}</span>`);

        marker.on('click', () => activateCollectionCard(point.id));
        collectionMarkers.set(point.id, marker);
        pointBounds.push([point.latitude, point.longitude]);
      });

      regionalRepresentatives.forEach((representative) => {
        const logoMarkup = representative.teams.map((team) => {
          const logoSource = regionalTeamLogoSources[team.logoKey];
          return logoSource
            ? `<img src="${logoSource}" alt="">`
            : `<span class="regional-representative-marker-fallback">${team.number}</span>`;
        }).join('');
        const markerLabel = `${representative.name}, equipes ${representative.teams.map((team) => `#${team.number}`).join(' e ')}, representante da região ${representative.region}`;
        const markerLayout = representative.teams.length > 1 ? 'regional-representative-marker--pair' : 'regional-representative-marker--single';
        const representativeIcon = window.L.divIcon({
          className: '',
          html: `<span class="regional-representative-marker regional-representative-marker--${representative.markerType} ${markerLayout}" aria-label="${markerLabel}">${logoMarkup}</span>`,
          iconSize: [66, 66],
          iconAnchor: [33, 33],
          popupAnchor: [0, -28],
        });
        const teamLinks = representative.teams.map((team) => {
          const logoSource = regionalTeamLogoSources[team.logoKey];
          const teamLogo = logoSource ? `<img src="${logoSource}" alt="">` : '';
          return `<a class="representative-popup-team" href="${team.url}" target="_blank" rel="noopener noreferrer">${teamLogo}<span>${team.program} #${team.number}</span></a>`;
        }).join('');
        const representativeMarker = window.L.marker(
          [representative.latitude, representative.longitude],
          { icon: representativeIcon, zIndexOffset: 500 }
        ).bindPopup(
          `<div class="representative-popup"><strong>${representative.name}</strong><span>Representante oficial do PotiTransforma · Região ${representative.region}</span><span>Logo centralizada na região. Equipe sediada em ${representative.city}.</span><div class="representative-popup-teams">${teamLinks}</div></div>`
        ).addTo(collectionMap);

        representativeMarkers.set(representative.id, representativeMarker);
      });

      const founderIcon = window.L.divIcon({
        className: '',
        html: '<span class="regional-representative-marker regional-representative-marker--founder regional-representative-marker--single" role="img" aria-label="POTIBAT equipe 9048, equipe fundadora do projeto. Clique para abrir os pontos de coleta do RN."><img src="assets/logo-potibat.png" alt=""></span>',
        iconSize: [66, 66],
        iconAnchor: [33, 33],
        popupAnchor: [0, -28],
      });
      founderMapMarker = window.L.marker([-8.4, -41], {
        icon: founderIcon,
        title: 'Equipe fundadora do projeto POTIBAT #9048. Clique para ver os pontos de coleta do RN.',
        zIndexOffset: 900,
      }).addTo(collectionMap);
      founderMapMarker.on('click', () => {
        collectionPointsAreVisible = true;
        collectionMarkers.forEach((marker) => marker.addTo(collectionMap));
        founderRegionMapButton?.setAttribute('aria-pressed', 'true');
        representativeMapButtons.forEach((button) => button.setAttribute('aria-pressed', 'false'));
        hasMapFocus = true;
        collectionRouteLayer?.remove();
        collectionRouteLayer = null;
        collectionRouteSummary.hidden = true;
        collectionMap.fitBounds(pointBounds, {
          padding: [42, 42],
          maxZoom: 8,
          animate: !prefersReducedMotion,
        });
        setCollectionStatus('Os pontos de coleta cadastrados no RN estão destacados no mapa.');
      });

      collectionMap.setView([-15, -52], 4, { animate: !prefersReducedMotion });
      collectionMap.on('zoomend', () => {
        collectionMapShell?.classList.toggle('is-regional-overview', collectionMap.getZoom() <= 5);
      });
      collectionMapShell?.classList.toggle('is-regional-overview', collectionMap.getZoom() <= 5);
      collectionMapShell?.classList.add('is-ready');
      loadRepresentativeRegionLayer();
      window.setTimeout(() => collectionMap.invalidateSize(), 120);
      return true;
    }

    function focusRegionalRepresentative(representativeId) {
      if (!initializeCollectionMap()) return;

      representativeMapButtons.forEach((button) => {
        button.setAttribute('aria-pressed', String(button.dataset.selectRepresentative === representativeId));
      });
      founderRegionMapButton?.setAttribute('aria-pressed', 'false');
      collectionRouteLayer?.remove();
      collectionRouteLayer = null;
      collectionRouteSummary.hidden = true;

      const representativeMarker = representativeMarkers.get(representativeId);
      if (!representativeMarker) return;
      hasMapFocus = true;
      collectionMap.flyTo(representativeMarker.getLatLng(), 5.6, { animate: !prefersReducedMotion });
      representativeMarker.openPopup();
    }

    function focusFounderRegion() {
      if (!initializeCollectionMap()) return;

      founderRegionMapButton?.setAttribute('aria-pressed', 'true');
      representativeMapButtons.forEach((button) => button.setAttribute('aria-pressed', 'false'));
      collectionRouteLayer?.remove();
      collectionRouteLayer = null;
      collectionRouteSummary.hidden = true;

      const founderPosition = founderMapMarker?.getLatLng();
      if (!founderPosition) return;
      hasMapFocus = true;
      collectionMap.flyTo(founderPosition, 5.6, { animate: !prefersReducedMotion });
      collectionMapElement.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'center',
      });
      setCollectionStatus('Clique no símbolo POTIBAT #9048 para exibir os pontos de coleta do RN.');
    }
    function updateExternalRoutes(origin) {
      collectionPoints.forEach((point) => {
        const link = document.querySelector(`[data-external-route="${point.id}"]`);
        if (!link) return;

        const routeUrl = new URL('https://www.google.com/maps/dir/');
        routeUrl.searchParams.set('api', '1');
        routeUrl.searchParams.set('origin', `${origin.latitude},${origin.longitude}`);
        routeUrl.searchParams.set('destination', `${point.latitude},${point.longitude}`);
        link.href = routeUrl.toString();
      });
    }

    function showCollectionUserOnMap(origin) {
      if (!collectionMap) return;

      if (collectionUserMarker) collectionUserMarker.remove();

      const userIcon = window.L.divIcon({
        className: '',
        html: '<span class="collection-user-marker" aria-hidden="true"></span>',
        iconSize: [20, 20],
        iconAnchor: [10, 10],
      });

      collectionUserMarker = window.L.marker([origin.latitude, origin.longitude], {
        icon: userIcon,
        zIndexOffset: 1000,
      })
        .addTo(collectionMap)
        .bindPopup('<strong>Você está aqui</strong>');
      hasMapFocus = true;
    }

    async function getRoadDistances(origin) {
      const coordinates = [origin, ...collectionPoints]
        .map((point) => `${point.longitude},${point.latitude}`)
        .join(';');
      const destinations = collectionPoints.map((_, index) => index + 1).join(';');
      const requestUrl = `https://router.project-osrm.org/table/v1/driving/${coordinates}?sources=0&destinations=${destinations}&annotations=distance,duration`;
      const response = await fetch(requestUrl);

      if (!response.ok) throw new Error('Não foi possível comparar as rotas.');

      const data = await response.json();
      const distances = data.distances?.[0];
      const durations = data.durations?.[0];

      if (data.code !== 'Ok' || !distances?.length) {
        throw new Error('O serviço de rotas não retornou distâncias válidas.');
      }

      return collectionPoints.map((point, index) => ({
        ...point,
        distanceMeters: distances[index],
        durationSeconds: durations?.[index],
        distanceMethod: 'road',
      }));
    }

    function getDirectDistances(origin) {
      return collectionPoints.map((point) => ({
        ...point,
        distanceMeters: directDistanceInMeters(origin, point),
        durationSeconds: null,
        distanceMethod: 'direct',
      }));
    }

    function renderCollectionRanking(ranking) {
      ranking.forEach((point, index) => {
        const card = document.querySelector(`[data-collection-card="${point.id}"]`);
        if (!card) return;

        card.classList.toggle('is-nearest', index === 0);
        card.querySelector('[data-point-rank]').textContent = index === 0 ? 'MAIS PRÓXIMO' : `PONTO ${String(index + 1).padStart(2, '0')}`;

        const distanceLabel = card.querySelector('[data-point-distance]');
        const distanceMethod = point.distanceMethod === 'road' ? 'pela rota' : 'em linha reta';
        distanceLabel.textContent = `${formatCollectionDistance(point.distanceMeters)} ${distanceMethod}`;
        collectionPointsContainer.appendChild(card);
      });
    }

    async function drawCollectionRoute(point, rankingData = null) {
      if (!currentCollectionPosition) return false;

      routeRequestController?.abort();
      routeRequestController = new AbortController();
      const origin = currentCollectionPosition;
      const coordinates = `${origin.longitude},${origin.latitude};${point.longitude},${point.latitude}`;
      const requestUrl = `https://router.project-osrm.org/route/v1/driving/${coordinates}?overview=full&geometries=geojson&steps=false`;

      try {
        const response = await fetch(requestUrl, { signal: routeRequestController.signal });
        if (!response.ok) throw new Error('Rota indisponível.');

        const data = await response.json();
        const route = data.routes?.[0];
        if (data.code !== 'Ok' || !route?.geometry?.coordinates) {
          throw new Error('Rota indisponível.');
        }

        if (collectionMap) {
          collectionRouteLayer?.remove();
          const routeCoordinates = route.geometry.coordinates.map(([longitude, latitude]) => [latitude, longitude]);
          collectionRouteLayer = window.L.polyline(routeCoordinates, {
            color: '#e4202e',
            weight: 5,
            opacity: 0.92,
            lineCap: 'round',
            lineJoin: 'round',
          }).addTo(collectionMap);
          hasMapFocus = true;
          collectionMap.fitBounds(collectionRouteLayer.getBounds(), {
            padding: [48, 48],
            animate: !prefersReducedMotion,
          });
          collectionMarkers.get(point.id)?.openPopup();
        }

        const distance = formatCollectionDistance(route.distance);
        const duration = formatCollectionDuration(route.duration);
        collectionRouteSummary.hidden = false;
        collectionRouteSummary.innerHTML = `<strong>ROTA RECOMENDADA</strong> ${point.name} · ${distance} · cerca de ${duration} de carro.`;

        if (rankingData) {
          rankingData.distanceMeters = route.distance;
          rankingData.durationSeconds = route.duration;
        }
        return true;
      } catch (error) {
        if (error.name === 'AbortError') return false;

        if (collectionMap) {
          collectionMap.fitBounds(
            [
              [origin.latitude, origin.longitude],
              [point.latitude, point.longitude],
            ],
            { padding: [48, 48], animate: !prefersReducedMotion }
          );
        }

        collectionRouteSummary.hidden = false;
        collectionRouteSummary.innerHTML = `<strong>PONTO MAIS PRÓXIMO</strong> ${point.name}. Use “Abrir rota” para continuar no seu aplicativo de mapas.`;
        return false;
      }
    }

    async function showCollectionPoint(pointId, options = {}) {
      const point = getCollectionPoint(pointId);
      if (!point) return;

      initializeCollectionMap();
      if (!collectionPointsAreVisible) {
        const founderPosition = founderMapMarker?.getLatLng();
        if (founderPosition) {
          hasMapFocus = true;
          collectionMap.flyTo(founderPosition, 5.6, { animate: !prefersReducedMotion });
        }
        setCollectionStatus('Clique na logo POTIBAT #9048 no mapa para abrir os pontos de coleta do RN.');
        return;
      }
      activateCollectionCard(point.id);

      if (collectionMap && !currentCollectionPosition) {
        hasMapFocus = true;
        collectionMap.flyTo([point.latitude, point.longitude], 15, {
          animate: !prefersReducedMotion,
        });
        collectionMarkers.get(point.id)?.openPopup();
      }

      if (currentCollectionPosition) {
        setCollectionStatus(`Calculando a rota até ${point.name}...`);
        const routeWasDrawn = await drawCollectionRoute(point, options.rankingData);
        setCollectionStatus(
          routeWasDrawn
            ? `Rota calculada até ${point.name}. Você também pode abri-la no seu aplicativo de mapas.`
            : `${point.name} foi selecionado. Use o link “Abrir rota” para navegar até a unidade.`,
          routeWasDrawn ? 'success' : 'error'
        );
      } else {
        collectionRouteSummary.hidden = false;
        collectionRouteSummary.innerHTML = `<strong>PONTO SELECIONADO</strong> ${point.name}. Use sua localização para calcular a rota no mapa.`;
        setCollectionStatus('Ponto exibido no mapa. Permita a localização para calcular sua rota.');
      }
    }

    async function findNearestCollectionPoint(origin) {
      setCollectionStatus('Comparando as rotas até os pontos de coleta...');
      let ranking;

      try {
        ranking = await getRoadDistances(origin);
      } catch {
        ranking = getDirectDistances(origin);
      }

      ranking.sort((firstPoint, secondPoint) => firstPoint.distanceMeters - secondPoint.distanceMeters);
      renderCollectionRanking(ranking);

      const nearestPoint = ranking[0];
      await showCollectionPoint(nearestPoint.id, { rankingData: nearestPoint });
    }

    function resetCollectionLocationButton() {
      isFindingCollectionPoint = false;
      collectionLocationButton.disabled = false;
      collectionLocationButton.removeAttribute('aria-busy');
      collectionLocationButton.textContent = currentCollectionPosition
        ? 'Atualizar minha localização'
        : 'Usar minha localização';
    }

    function requestNearestCollectionPoint() {
      if (isFindingCollectionPoint) return;

      initializeCollectionMap();
      if (!collectionPointsAreVisible) {
        setCollectionStatus('Clique na logo POTIBAT #9048 no mapa para abrir os pontos antes de buscar o mais próximo.');
        return;
      }

      if (!('geolocation' in navigator)) {
        setCollectionStatus('Seu navegador não oferece geolocalização. Use os links “Abrir rota” nos pontos de coleta.', 'error');
        return;
      }

      isFindingCollectionPoint = true;
      collectionLocationButton.disabled = true;
      collectionLocationButton.setAttribute('aria-busy', 'true');
      collectionLocationButton.textContent = 'Localizando...';
      setCollectionStatus('Solicitando acesso à sua localização...');

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          currentCollectionPosition = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          };
          updateExternalRoutes(currentCollectionPosition);
          showCollectionUserOnMap(currentCollectionPosition);

          try {
            await findNearestCollectionPoint(currentCollectionPosition);
          } finally {
            resetCollectionLocationButton();
          }
        },
        (error) => {
          const permissionWasDenied = error.code === error.PERMISSION_DENIED;
          setCollectionStatus(
            permissionWasDenied
              ? 'A localização não foi autorizada. Ative a permissão do navegador ou escolha um dos pontos abaixo.'
              : 'Não foi possível obter sua localização agora. Tente novamente ou use os links “Abrir rota”.',
            'error'
          );
          resetCollectionLocationButton();
        },
        {
          enableHighAccuracy: false,
          timeout: 12000,
          maximumAge: 300000,
        }
      );
    }

    collectionLocationButton.addEventListener('click', requestNearestCollectionPoint);
    founderRegionMapButton?.addEventListener('click', focusFounderRegion);

    representativeMapButtons.forEach((button) => {
      button.addEventListener('click', () => {
        focusRegionalRepresentative(button.dataset.selectRepresentative);
      });
    });

    collectionEntryButtons.forEach((entryButton) => {
      entryButton.addEventListener('click', (event) => {
        event.preventDefault();
        if (window.location.hash !== '#pontos-coleta') {
          window.history.pushState(null, '', '#pontos-coleta');
        }
        collectionSection.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
        requestNearestCollectionPoint();
        window.setTimeout(() => collectionMap?.invalidateSize(), 520);
      });
    });

    document.querySelectorAll('[data-select-collection]').forEach((button) => {
      button.addEventListener('click', () => showCollectionPoint(button.dataset.selectCollection));
    });

    if ('IntersectionObserver' in window) {
      const collectionMapObserver = new IntersectionObserver(
        (entries, observer) => {
          if (!entries.some((entry) => entry.isIntersecting)) return;
          initializeCollectionMap();
          observer.disconnect();
        },
        { rootMargin: '240px 0px' }
      );
      collectionMapObserver.observe(collectionSection);
    } else {
      initializeCollectionMap();
    }
  }

  /* -----------------------------------------------------------
     8. ANO ATUAL AUTOMÁTICO NO RODAPÉ
  ----------------------------------------------------------- */
  const yearSpan = document.getElementById('current-year');
  if (yearSpan) {
    yearSpan.textContent = new Date().getFullYear();
  }

  /* -----------------------------------------------------------
     9. FECHAR MENU MOBILE AO REDIMENSIONAR PARA DESKTOP
     Evita que o painel mobile fique "preso" aberto caso o
     usuário gire o dispositivo ou redimensione a janela.
  ----------------------------------------------------------- */
  window.addEventListener('resize', () => {
    if (window.innerWidth >= 900 && mobileNav.classList.contains('open')) {
      setMobileMenu(false);
    }
  });

  window.addEventListener('pagehide', () => {
    document.body.style.overflow = '';
  });

});

