const tolerance = 2; // Fractional pixels at non-integer zoom levels.
const fadeDuration = 480;
const gestureGap = 145;

export function watchChapterTurns(sections: HTMLElement[], select: (id: string) => void) {
  const header = document.querySelector(".counselo-header");
  const headerBottom = () => header?.getBoundingClientRect().bottom ?? 0;
  let fading: HTMLElement | undefined;
  let animation: Animation | undefined;

  function finish() {
    if (animation) {
      animation.onfinish = null;
      animation.cancel();
    }
    animation = undefined;
    fading?.removeAttribute("data-fading");
    fading = undefined;
  }

  // Measure against the fixed header on every turn, including after a resize
  // or disclosure. Never accumulate rounded heights from earlier slides.
  function visibleIndex(top: number) {
    return sections.findIndex(section => {
      if (section === fading) return false;
      const rect = section.getBoundingClientRect();
      return rect.top <= top + tolerance && rect.bottom > top + tolerance;
    });
  }

  function show(from: HTMLElement | undefined, to: HTMLElement, alignEnd = false) {
    finish();
    const rect = to.getBoundingClientRect();
    const start = window.scrollY;
    const offset = rect.top - headerBottom();
    const distance = alignEnd ? Math.max(offset, rect.bottom - innerHeight) : offset;
    window.scrollTo({ top: start + distance, behavior: "instant" });
    select(to.id);

    // Keep the outgoing chapter at its previous screen position. Only opacity
    // changes during the fade, with no layout reads or scroll writes per frame.
    const delta = window.scrollY - start;
    if (!from || from === to || Math.abs(delta) < tolerance || !from.animate) return;
    fading = from;
    from.setAttribute("data-fading", "");
    const transform = `translate3d(0, ${delta}px, 0)`;
    animation = from.animate([{ transform, opacity: 1 }, { transform, opacity: 0 }], {
      duration: fadeDuration, easing: "cubic-bezier(.4, 0, .2, 1)",
    });
    animation.onfinish = finish;
  }

  // Leave the interior of tall slides to the browser. Clamp the last wheel
  // or page-key increment so a large delta cannot jump over unread content.
  function turn(step: number, amount: number) {
    const top = headerBottom();
    const index = visibleIndex(top);
    const current = sections[index];
    if (!current) return false;
    const rect = current.getBoundingClientRect();
    const remaining = step > 0 ? rect.bottom - innerHeight : top - rect.top;
    if (remaining > tolerance) {
      if (remaining > amount) return false;
      window.scrollBy({ top: step * remaining, behavior: "instant" });
      return true;
    }
    const destination = sections[index + step];
    if (!destination) return false;
    show(current, destination, step < 0);
    return true;
  }

  function reserved(event: Event) {
    return event.defaultPrevented || document.querySelector('[role="dialog"],dialog[open]') ||
      (event.target instanceof Element && event.target.closest("textarea,select,[contenteditable],input:not([type=radio])"));
  }

  let lastWheel = -Infinity;
  let direction = 0;
  let total = 0;
  let consumed = false;
  function onWheel(event: WheelEvent) {
    if (!event.cancelable || event.ctrlKey || event.shiftKey || event.metaKey ||
        Math.abs(event.deltaY) <= Math.abs(event.deltaX) || reserved(event)) return;
    const now = event.timeStamp;
    const step = Math.sign(event.deltaY);
    if (now - lastWheel > gestureGap || direction !== step) {
      direction = step;
      consumed = !!animation;
      total = 0;
    }
    lastWheel = now;
    if (!consumed && !animation) {
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1;
      const delta = Math.abs(event.deltaY) * unit;
      total += delta;
      // Reject small trackpad jitters at a slide boundary.
      if (total < 8 && visibleIndex(headerBottom()) !== -1) {
        event.preventDefault();
        return;
      }
      consumed = turn(step, delta);
    }
    if (consumed || animation) event.preventDefault();
  }

  function onKey(event: KeyboardEvent) {
    if (["Escape", "Tab", "Home", "End"].includes(event.key)) finish();
    if (event.metaKey || event.ctrlKey || event.altKey || reserved(event)) return;
    const space = event.key === " ";
    if (event.shiftKey && !space) return;
    const arrow = event.key.startsWith("Arrow");
    if ((arrow || space) && event.target instanceof Element && event.target.closest("button,summary,input,audio,video")) return;
    const step = space ? (event.shiftKey ? -1 : 1) :
      ["PageDown", "ArrowDown"].includes(event.key) ? 1 : ["PageUp", "ArrowUp"].includes(event.key) ? -1 : 0;
    if (step && (animation || turn(step, arrow ? 40 : innerHeight - headerBottom()))) event.preventDefault();
  }

  // A flick inside a long chapter must not coast through its last lines
  // and into another slide. Measure the reading range once per gesture.
  let origin: Touch | undefined;
  let swiped = false;
  let reading: { start: number; min: number; max: number; y: number; time: number; speed: number } | undefined;
  function onTouchStart(event: TouchEvent) {
    origin = event.touches.length === 1 && !reserved(event) && (window.visualViewport?.scale ?? 1) === 1
      ? event.touches[0] : undefined;
    swiped = false;
    reading = undefined;
  }

  function onTouchMove(event: TouchEvent) {
    if (!origin || !event.cancelable || event.defaultPrevented) return;
    const point = event.touches[0];
    const dy = origin.clientY - point.clientY;
    const dx = origin.clientX - point.clientX;
    if (!swiped && !reading) {
      if (Math.abs(dx) >= Math.abs(dy)) {
        origin = undefined;
        return;
      }
      const top = headerBottom();
      const current = sections[visibleIndex(top)];
      if (!current) return;
      const rect = current.getBoundingClientRect();
      const start = window.scrollY;
      const min = start + rect.top - top;
      const max = start + rect.bottom - innerHeight;
      if (dy > 0 ? start < max - tolerance : start > min + tolerance) {
        reading = { start, min, max, y: point.clientY, time: event.timeStamp, speed: 0 };
      } else if (Math.abs(dy) >= 26) {
        swiped = !!animation || turn(Math.sign(dy), 0);
        if (!swiped) {
          origin = undefined;
          return;
        }
      }
    }
    event.preventDefault();
    if (reading) {
      const elapsed = event.timeStamp - reading.time;
      if (elapsed > 0) reading.speed = (reading.y - point.clientY) / elapsed;
      reading.time = event.timeStamp;
      reading.y = point.clientY;
      window.scrollTo({ top: Math.min(reading.max, Math.max(reading.min, reading.start + dy)), behavior: "instant" });
    }
  }

  function onTouchEnd(event: TouchEvent) {
    if (reading && event.type === "touchend" && event.timeStamp - reading.time < 80) {
      const rest = window.scrollY + reading.speed * 140;
      const top = Math.min(reading.max, Math.max(reading.min, rest));
      if (Math.abs(top - window.scrollY) > tolerance) window.scrollTo({ top, behavior: "smooth" });
    }
    reading = undefined;
    origin = undefined;
  }

  function onClick(event: MouseEvent) {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element && event.target.closest<HTMLAnchorElement>('.chapters a[href^="#"]');
    if (!link || link.target || !link.hash) return;
    const target = document.getElementById(link.hash.slice(1));
    const to = target?.closest<HTMLElement>(".chapter");
    if (!to || !sections.includes(to) || (target !== to && !target?.matches(".about-team-anchor,#services-by-country"))) return;
    event.preventDefault();
    const from = sections[visibleIndex(headerBottom())];
    const oldURL = location.href;
    if (location.hash !== link.hash) {
      history.pushState(history.state, "", link.hash);
      window.dispatchEvent(new HashChangeEvent("hashchange", { oldURL, newURL: location.href }));
    }
    show(from, to);
    if (from !== to && !link.closest(".chapter-index")) {
      to.tabIndex = -1;
      to.focus({ preventScroll: true });
    }
  }

  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  window.addEventListener("wheel", onWheel, { ...options, passive: false });
  window.addEventListener("touchstart", onTouchStart, { ...options, passive: true });
  window.addEventListener("touchmove", onTouchMove, { ...options, passive: false });
  window.addEventListener("touchend", onTouchEnd, options);
  window.addEventListener("touchcancel", onTouchEnd, options);
  window.addEventListener("keydown", onKey, options);
  window.addEventListener("click", onClick, options);
  window.addEventListener("popstate", finish, options);
  window.addEventListener("resize", finish, options);
  return () => {
    listeners.abort();
    finish();
  };
}
