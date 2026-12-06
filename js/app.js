import { formatRehearsalDate, rehearsalStatus } from "./ensayos.js";
import { loadSiteData } from "./load-data.js";
import {
  POR_ASIGNAR,
  participantRoleSummaries,
  resolveDramaCast,
  resolveDialogues
} from "./reparto-dialogos.js";

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    };
    return entities[character];
  });
}

function fallback(value, replacement = POR_ASIGNAR) {
  return typeof value === "string" && value.trim() ? value.trim() : replacement;
}

function showError(error) {
  const message = document.querySelector("#page-message");
  console.error(error);

  if (message) {
    message.textContent =
      "No se pudo cargar el contenido. Revisa los archivos JSON e intenta de nuevo.";
    message.hidden = false;
  }
}

function dramaMap(data) {
  return new Map(data.dramas.map((drama) => [drama.id, drama]));
}

function setupNavigation() {
  const page = document.body.dataset.page;
  document.querySelectorAll("[data-nav]").forEach((link) => {
    if (link.dataset.nav === page) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });

  const button = document.querySelector("#menuButton");
  const close = document.querySelector("#menuClose");
  const overlay = document.querySelector("#menuOverlay");
  const backdrop = document.querySelector("#menuBackdrop");

  if (!button || !close || !overlay || !backdrop) {
    return;
  }

  let previousFocus = null;

  const setOpen = (open) => {
    overlay.classList.toggle("active", open);
    backdrop.classList.toggle("active", open);
    document.body.classList.toggle("menu-open", open);
    overlay.setAttribute("aria-hidden", String(!open));
    backdrop.setAttribute("aria-hidden", String(!open));
    button.setAttribute("aria-expanded", String(open));
    overlay.inert = !open;

    if (open) {
      previousFocus = document.activeElement;
      close.focus();
    } else if (previousFocus instanceof HTMLElement) {
      previousFocus.focus();
    }
  };

  button.addEventListener("click", () => setOpen(!overlay.classList.contains("active")));
  close.addEventListener("click", () => setOpen(false));
  backdrop.addEventListener("click", () => setOpen(false));
  overlay.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => setOpen(false)));
  document.addEventListener("keydown", (event) => {
    if (!overlay.classList.contains("active")) {
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      return;
    }

    if (event.key === "Tab") {
      const focusable = [...overlay.querySelectorAll("a[href], button")].filter(
        (item) => item.getClientRects().length > 0
      );
      const first = focusable[0];
      const last = focusable.at(-1);

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    }
  });
}

function createPoster(path) {
  const image = document.createElement("img");
  image.src = path;
  image.alt = "";
  image.decoding = "async";
  image.fetchPriority = "high";
  return image;
}

function renderHero(data) {
  const hero = document.querySelector("#hero");
  const media = document.querySelector("#hero-media");
  if (!hero || !media) {
    return;
  }

  const title = fallback(data.site.title, "Rescate");
  const subtitle = fallback(data.site.subtitle, "Próximamente");
  document.querySelector("#hero-event").textContent = fallback(
    data.site.eventName,
    "Ministerio de Dramas"
  );
  document.querySelector("#hero-title").textContent = title;
  document.querySelector("#hero-subtitle").textContent = subtitle;
  document.title = `${title} | Ministerio de Dramas`;

  const posterPath = data.site.hero?.poster || data.site.hero?.image;
  const imagePath = data.site.hero?.image || posterPath;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const useVideo =
    data.site.hero?.type === "video" &&
    data.site.hero?.video &&
    !reducedMotion.matches;

  if (useVideo) {
    const audioToggle = document.querySelector("#hero-audio-toggle");
    const video = document.createElement("video");
    video.muted = true;
    video.autoplay = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = "metadata";
    video.poster = posterPath || "";
    video.src = data.site.hero.video;
    video.setAttribute("aria-label", "Video de fondo del Ministerio de Dramas Rescate");
    video.defaultMuted = true;

    const updateAudioToggle = () => {
      if (!audioToggle) {
        return;
      }

      const label = video.muted ? "Activar audio" : "Silenciar audio";
      audioToggle.querySelector(".hero-audio-label").textContent = label;
      audioToggle.setAttribute("aria-label", `${label} del video`);
      audioToggle.setAttribute("aria-pressed", String(!video.muted));
    };

    if (audioToggle) {
      audioToggle.hidden = false;
      audioToggle.setAttribute("aria-pressed", "false");
      audioToggle.addEventListener("click", async () => {
        video.muted = !video.muted;
        updateAudioToggle();

        if (video.paused) {
          try {
            await video.play();
          } catch (error) {
            console.error("No se pudo reproducir el video", error);
            video.muted = true;
            updateAudioToggle();
          }
        }
      });
      video.addEventListener("volumechange", updateAudioToggle);
    }

    video.addEventListener("error", () => {
      if (audioToggle) {
        audioToggle.hidden = true;
      }
      media.replaceChildren(posterPath ? createPoster(posterPath) : document.createTextNode(""));
    });
    media.replaceChildren(video);
    video.play().catch(() => {
      if (posterPath) {
        media.replaceChildren(createPoster(posterPath));
      }
    });
    reducedMotion.addEventListener?.("change", (event) => {
      if (event.matches && posterPath) {
        video.pause();
        if (audioToggle) {
          audioToggle.hidden = true;
        }
        media.replaceChildren(createPoster(posterPath));
      }
    });
  } else if (imagePath) {
    media.replaceChildren(createPoster(imagePath));
  }
}

function rehearsalDramaList(rehearsal, dramasById) {
  if (!Array.isArray(rehearsal.dramaIds) || rehearsal.dramaIds.length === 0) {
    return `<p class="empty-state">Aún no se ha publicado</p>`;
  }

  const items = rehearsal.dramaIds.map((dramaId) => {
    const drama = dramasById.get(dramaId);
    return `<li>${
      drama
        ? `<a href="drama.html?id=${encodeURIComponent(drama.id)}">${escapeHtml(drama.title)}</a>`
        : escapeHtml(dramaId)
    }</li>`;
  });

  return `<ol class="ordered-drama-list">${items.join("")}</ol>`;
}

function renderHome(data) {
  renderHero(data);
  document.querySelector("#program-intro").textContent = fallback(
    data.site.intro,
    "El Rescate se realiza cada cuatro meses."
  );

  const dramasById = dramaMap(data);
  const rehearsals = document.querySelector("#rehearsal-list");
  rehearsals.innerHTML = data.rehearsals
    .map((rehearsal) => {
      const status = rehearsalStatus(
        rehearsal,
        data.rehearsalTimeZone,
        new Date()
      );
      const statusText = status === "completed" ? "Realizado" : status === "scheduled" ? "Programado" : "Por publicar";
      const date = formatRehearsalDate(rehearsal.date);

      return `
        <article class="card rehearsal-card">
          <div class="card-label">
            <span class="day">${escapeHtml(rehearsal.label || "Por publicar")}</span>
            <span class="status ${status === "completed" ? "status-complete" : ""}">${statusText}</span>
          </div>
          <dl class="meta-list">
            <div><dt>Fecha</dt><dd>${escapeHtml(date)}</dd></div>
            <div><dt>Hora</dt><dd>${escapeHtml(fallback(rehearsal.time, "Por publicar"))}</dd></div>
            <div><dt>Lugar</dt><dd>${escapeHtml(fallback(rehearsal.place, "Por publicar"))}</dd></div>
          </dl>
          ${rehearsal.note ? `<p class="rehearsal-note"><strong>Nota:</strong> ${escapeHtml(rehearsal.note)}</p>` : ""}
          <h3>Dramas a practicar</h3>
          ${rehearsalDramaList(rehearsal, dramasById)}
        </article>
      `;
    })
    .join("");

  const dramas = [...data.dramas].sort((left, right) => left.order - right.order);
  document.querySelector("#drama-list").innerHTML = dramas
    .map(
      (drama, index) => `
        <a class="drama-link" href="drama.html?id=${encodeURIComponent(drama.id)}">
          <span class="drama-number">${String(index + 1).padStart(2, "0")}</span>
          <span>
            <strong>${escapeHtml(drama.title)}</strong>
            <span class="drama-card-copy">${escapeHtml(fallback(drama.summary, "Próximamente"))}</span>
          </span>
          <span aria-hidden="true">→</span>
        </a>
      `
    )
    .join("");
}

function youtubeId(url) {
  if (!url) {
    return "";
  }

  const direct = url.match(/^[a-zA-Z0-9_-]{11}$/);
  if (direct) {
    return direct[0];
  }

  try {
    const parsed = new URL(url);
    if (parsed.hostname === "youtu.be") {
      return parsed.pathname.slice(1).split("/")[0].slice(0, 11);
    }
    if (parsed.hostname.endsWith("youtube.com")) {
      return (
        parsed.searchParams.get("v") ||
        parsed.pathname.match(/(?:embed|shorts)\/([a-zA-Z0-9_-]{11})/)?.[1] ||
        ""
      );
    }
  } catch (error) {
    console.error("URL de YouTube no válida", error);
  }

  return "";
}

function wardrobeForDrama(data, dramaId) {
  return (
    data.wardrobe.dramaWardrobe.find((item) => item.dramaId === dramaId)?.entries ||
    []
  );
}

function wardrobeCards(data, dramaId) {
  const entries = wardrobeForDrama(data, dramaId);
  const roleNames = data.roles
    .filter((role) => role.dramaId === dramaId)
    .map((role) => role.name);
  const hasGroupEntry = entries.some((entry) =>
    ["Todos", "Mujeres", "Varones"].includes(entry.appliesTo)
  );
  const cards = entries.map(
    (entry) => `
      <article class="card wardrobe-card">
        <p class="eyebrow">${escapeHtml(fallback(entry.appliesTo))}</p>
        <p>${escapeHtml(fallback(entry.description, "Próximamente"))}</p>
      </article>
    `
  );

  if (!hasGroupEntry) {
    roleNames
      .filter((roleName) => !entries.some((entry) => entry.appliesTo === roleName))
      .forEach((roleName) => {
        cards.push(`
          <article class="card wardrobe-card">
            <p class="eyebrow">${escapeHtml(roleName)}</p>
            <p>Usa el vestuario general.</p>
          </article>
        `);
      });
  }

  if (!cards.length) {
    return '<p class="empty-state">Usa el vestuario general.</p>';
  }

  return `<div class="wardrobe-grid">${cards.join("")}</div>`;
}

function renderDialogueBlocks(blocks, highlightedParticipantId = "") {
  if (blocks.length === 0) {
    return `<p class="empty-state">Próximamente</p>`;
  }

  return `<div class="dialogue-list">${blocks
    .map((block) => {
      const highlighted =
        highlightedParticipantId &&
        block.participantIds.includes(highlightedParticipantId);
      const text = fallback(block.text, "Próximamente");
      const speaker = block.speaker
        ? `<p class="dialogue-speaker">${escapeHtml(block.speaker)}</p>`
        : "";

      return `
        <article class="dialogue-block ${block.type === "stage-direction" ? "stage-direction" : ""} ${highlighted ? "highlighted" : ""}">
          ${speaker}
          <p>${escapeHtml(text)}</p>
        </article>
      `;
    })
    .join("")}</div>`;
}

function renderDramaPage(data) {
  const dramaId = new URLSearchParams(window.location.search).get("id");
  const drama = data.dramas.find((item) => item.id === dramaId);
  const container = document.querySelector("#drama-content");

  if (!drama) {
    document.querySelector("#drama-title").textContent = "Drama no encontrado";
    container.innerHTML =
      '<p class="empty-state">Selecciona un drama desde la página de inicio.</p><a class="button button-primary" href="index.html#dramas">Ver dramas</a>';
    return;
  }

  document.title = `${drama.title} | Rescate`;
  document.querySelector("#drama-event").textContent = data.site.eventName;
  document.querySelector("#drama-title").textContent = drama.title;
  document.querySelector("#drama-summary").textContent = fallback(
    drama.summary,
    "Próximamente"
  );

  const video = youtubeId(drama.youtubeUrl);
  const videoHtml = video
    ? `<div class="video-frame"><iframe src="https://www.youtube.com/embed/${video}" title="Video de ${escapeHtml(drama.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" referrerpolicy="origin" allowfullscreen loading="lazy"></iframe></div><a class="text-link video-external-link" href="https://www.youtube.com/watch?v=${video}" target="_blank" rel="noopener noreferrer">Ver video en YouTube <span aria-hidden="true">↗</span></a>`
    : '<p class="empty-state">Próximamente</p>';

  const cast = resolveDramaCast(drama.id, data);
  const castHtml = cast.length
    ? `<div class="cast-grid">${cast
        .map((slot) => {
          return `<div class="cast-row"><strong>${escapeHtml(slot.label)} — ${escapeHtml(slot.roleName)}</strong><span>${slot.isAssigned ? "Asignado" : "Espacio disponible"}</span></div>`;
        })
        .join("")}</div>`
    : '<p class="empty-state">Por asignar</p>';

  const wardrobeHtml = wardrobeCards(data, drama.id);
  const dialogue = resolveDialogues(data).filter(
    (item) => item.dramaId === drama.id
  );
  const blocks = dialogue.flatMap((item) => item.blocks);

  container.innerHTML = `
    <section class="content-section" aria-labelledby="video-title"><h2 id="video-title">Video</h2>${videoHtml}</section>
    <section class="content-section" aria-labelledby="cast-title"><h2 id="cast-title">Reparto</h2>${castHtml}</section>
    <section class="content-section" aria-labelledby="costume-title"><h2 id="costume-title">Vestuario</h2>${wardrobeHtml}<a class="text-link" href="vestuario.html">Vestuario general <span aria-hidden="true">→</span></a></section>
    <section class="content-section" aria-labelledby="dialogue-title"><h2 id="dialogue-title">Diálogos</h2>${renderDialogueBlocks(blocks)}</section>
  `;
}

function renderWardrobePage(data) {
  const rules = data.wardrobe.rules || [];
  const dramasById = dramaMap(data);
  document.querySelector("#wardrobe-content").innerHTML = `
    <section class="content-section" aria-labelledby="general-rules">
      <h2 id="general-rules">Reglas generales</h2>
      ${
        rules.length
          ? `<ul class="rule-list">${rules.map((rule) => `<li>${escapeHtml(rule)}</li>`).join("")}</ul>`
          : '<p class="empty-state">Próximamente</p>'
      }
    </section>
    <section class="content-section" aria-labelledby="by-drama">
      <h2 id="by-drama">Vestuario por drama</h2>
      <div class="wardrobe-grid">
        ${[...data.wardrobe.dramaWardrobe]
          .sort((left, right) => (dramasById.get(left.dramaId)?.order || 0) - (dramasById.get(right.dramaId)?.order || 0))
          .map((item) => {
            const drama = dramasById.get(item.dramaId);
            const entries = wardrobeForDrama(data, item.dramaId);
            const details = entries
              .map(
                (entry) => `
                  <div class="wardrobe-inline-row">
                    <strong>${escapeHtml(entry.appliesTo)}</strong>
                    <span>${escapeHtml(entry.description)}</span>
                  </div>
                `
              )
              .join("");
            return `
              <details class="wardrobe-accordion">
                <summary>
                  <span>${escapeHtml(drama?.title || POR_ASIGNAR)}</span>
                  <span class="accordion-arrow" aria-hidden="true">⌄</span>
                </summary>
                <div class="wardrobe-accordion-content">
                  ${details || '<p class="empty-state">Usa el vestuario general.</p>'}
                </div>
              </details>
            `;
          })
          .join("")}
      </div>
    </section>
  `;
}

function participantOption(participant, duplicates) {
  const name = fallback(participant.name);
  const label = duplicates.get(participant.name) > 1
    ? `${name} (${participant.id})`
    : name;
  return `<option value="${escapeHtml(participant.id)}">${escapeHtml(label)}</option>`;
}

function renderParticipationPage(data) {
  const select = document.querySelector("#participant-select");
  const content = document.querySelector("#participation-content");
  const availableParticipants = data.participants.filter(
    (participant) => participant.name && participant.id
  );
  const duplicates = new Map();
  availableParticipants.forEach((participant) => {
    duplicates.set(participant.name, (duplicates.get(participant.name) || 0) + 1);
  });

  select.innerHTML = `<option value="">Selecciona un nombre</option>${availableParticipants
    .map((participant) => participantOption(participant, duplicates))
    .join("")}`;

  const renderSelection = () => {
    const participantId = select.value;
    if (!participantId) {
      content.innerHTML =
        '<p class="empty-state">Selecciona un nombre para ver tu participación.</p>';
      return;
    }

    const participant = availableParticipants.find(
      (item) => item.id === participantId
    );
    const summaries = participantRoleSummaries(participantId, data);
    const dramaIds = [...new Set(summaries.map((item) => item.dramaId))];
    const dramasById = dramaMap(data);
    const resolvedDialogues = resolveDialogues(data);
    const total = summaries.length;

    const cards = dramaIds
      .sort((left, right) => (dramasById.get(left)?.order || 0) - (dramasById.get(right)?.order || 0))
      .map((dramaId) => {
        const drama = dramasById.get(dramaId);
        const roles = summaries.filter((item) => item.dramaId === dramaId);
        const wardrobe = wardrobeForDrama(data, dramaId);
        const blocks = resolvedDialogues
          .filter((dialogue) => dialogue.dramaId === dramaId)
          .flatMap((dialogue) => dialogue.blocks);

        return `
          <article class="card participation-drama">
            <p class="eyebrow">Participación</p>
            <h2>${escapeHtml(drama?.title || POR_ASIGNAR)}</h2>
            <h3>Papeles</h3>
            <ul class="detail-list">${roles.map((role) => `<li>${escapeHtml(role.roleName)}</li>`).join("")}</ul>
            <h3>Vestuario</h3>
            ${
              wardrobe.length
                ? `<ul class="detail-list">${wardrobe.map((item) => `<li><strong>${escapeHtml(item.appliesTo)}:</strong> ${escapeHtml(item.description)}</li>`).join("")}</ul>`
                : '<p class="empty-state">Próximamente</p>'
            }
            <h3>Diálogos</h3>
            ${renderDialogueBlocks(blocks, participantId)}
          </article>
        `;
      })
      .join("");

    content.innerHTML = `
      <p class="eyebrow">Participación de ${escapeHtml(participant?.name || POR_ASIGNAR)}</p>
      <div class="participation-total"><strong>${total}</strong><span>${total === 1 ? "papel en total" : "papeles en total"}</span></div>
      ${cards || '<p class="empty-state">Por asignar</p>'}
    `;
  };

  select.addEventListener("change", renderSelection);
  renderSelection();
}

async function start() {
  setupNavigation();

  try {
    const data = await loadSiteData();
    const page = document.body.dataset.page;

    if (page === "home") {
      renderHome(data);
    } else if (page === "drama") {
      renderDramaPage(data);
    } else if (page === "wardrobe") {
      renderWardrobePage(data);
    } else if (page === "participation") {
      renderParticipationPage(data);
    }
  } catch (error) {
    showError(error);
  }
}

start();
