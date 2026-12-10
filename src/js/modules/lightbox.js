/**
 * @file lightbox.js
 * @description Lightbox module utilizing native HTML5 Dialog APIs and Top-Layer rendering.
 * @module modules/lightbox
 */

/**
 * Initializes the image lightbox module by setting up DOM elements and binding event listeners.
 * @returns {void}
 */
export function initLightbox() {
  const dialog = document.querySelector("#lightbox-dialog");
  const closeBtn = document.querySelector("#lightbox-close-btn");
  const prevBtn = document.querySelector("#lightbox-prev-btn");
  const nextBtn = document.querySelector("#lightbox-next-btn");
  const targetImg = document.querySelector("#lightbox-target-img");
  const triggers = document.querySelectorAll("[data-lightbox-src]");

  if (
    !dialog ||
    !closeBtn ||
    !prevBtn ||
    !nextBtn ||
    !targetImg ||
    triggers.length === 0
  )
    return;

  // Position of the photo currently shown (index inside `triggers`)
  let currentIndex = 0;

  // With a single photo there is nothing to navigate to
  if (triggers.length < 2) {
    prevBtn.classList.add("hidden");
    nextBtn.classList.add("hidden");
  }

  /**
   * Shows the photo at the given position. Wraps around at both ends.
   * @param {number} index - Position of the photo inside `triggers`.
   */
  function showPhoto(index) {
    currentIndex = (index + triggers.length) % triggers.length;
    const trigger = triggers[currentIndex];

    targetImg.src = trigger.getAttribute("data-lightbox-src");
    targetImg.alt = trigger.querySelector("img")?.alt || "";

    // Preload the neighbours so next/previous appear instantly
    [currentIndex - 1, currentIndex + 1].forEach((i) => {
      const neighbour = triggers[(i + triggers.length) % triggers.length];
      const src = neighbour.getAttribute("data-lightbox-src");
      if (src) {
        const preloader = new Image();
        preloader.src = src;
      }
    });
  }

  /**
   * Opens the Lightbox dialog window overlay.
   * @param {number} index - Position of the clicked photo inside `triggers`.
   */
  function openLightbox(index) {
    showPhoto(index);
    dialog.classList.remove("hidden");
    dialog.showModal();
    document.body.classList.add("overflow-hidden");

    const imgWrapper = targetImg.parentElement;
    if (imgWrapper) {
      requestAnimationFrame(() => {
        imgWrapper.classList.remove("scale-95");
        imgWrapper.classList.add("scale-100");
      });
    }
  }

  /**
   * Closes the Lightbox dialog window overlay.
   */
  function closeLightbox() {
    const imgWrapper = targetImg.parentElement;
    if (imgWrapper) {
      imgWrapper.classList.remove("scale-100");
      imgWrapper.classList.add("scale-95");
    }

    dialog.close();
    dialog.classList.add("hidden");
    document.body.classList.remove("overflow-hidden");

    // Return focus to the photo the user was last viewing
    triggers[currentIndex].focus();

    targetImg.removeAttribute("src");
    targetImg.alt = "";
  }

  // --- Event Bindings ---
  triggers.forEach((btnTrigger, index) => {
    btnTrigger.addEventListener("click", () => openLightbox(index));
  });

  closeBtn.addEventListener("click", closeLightbox);
  prevBtn.addEventListener("click", () => showPhoto(currentIndex - 1));
  nextBtn.addEventListener("click", () => showPhoto(currentIndex + 1));

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) {
      closeLightbox();
    }
  });

  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeLightbox();
  });

  dialog.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") showPhoto(currentIndex - 1);
    if (event.key === "ArrowRight") showPhoto(currentIndex + 1);
  });

  // Touch: horizontal swipe changes photo
  const SWIPE_THRESHOLD = 50; // minimum horizontal distance in px
  let swipeStart = null;

  dialog.addEventListener(
    "touchstart",
    (event) => {
      // Ignore multi-finger gestures such as pinch-zoom
      swipeStart =
        event.touches.length === 1
          ? { x: event.touches[0].clientX, y: event.touches[0].clientY }
          : null;
    },
    { passive: true },
  );

  dialog.addEventListener(
    "touchend",
    (event) => {
      if (!swipeStart) return;

      const deltaX = event.changedTouches[0].clientX - swipeStart.x;
      const deltaY = event.changedTouches[0].clientY - swipeStart.y;
      swipeStart = null;

      // Must be long enough and clearly more horizontal than vertical
      if (Math.abs(deltaX) < SWIPE_THRESHOLD) return;
      if (Math.abs(deltaX) < Math.abs(deltaY) * 1.5) return;

      // Finger moves left = next photo, right = previous photo
      showPhoto(deltaX < 0 ? currentIndex + 1 : currentIndex - 1);
    },
    { passive: true },
  );
}
