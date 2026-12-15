document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("[data-mailto-form]").forEach((form) => {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const fields = new FormData(form);
      const subject = `[VFN website] ${fields.get("topic") || "General enquiry"}`;
      const body = [`Name: ${fields.get("name")}`, `Email: ${fields.get("email")}`, "", String(fields.get("message") || "")].join("\n");
      const choices = form.querySelector("[data-email-choices]");
      if (!choices) return;
      const params = new URLSearchParams({ to: "info@villagesfuturenet.org", subject, body });
      choices.querySelector('[data-email-client="default"]').href = `mailto:info@villagesfuturenet.org?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      choices.querySelector('[data-email-client="gmail"]').href = `https://mail.google.com/mail/?view=cm&fs=1&${params}`;
      choices.querySelector('[data-email-client="outlook"]').href = `https://outlook.office.com/mail/deeplink/compose?${params}`;
      choices.hidden = false;
    });
  });

  const impactGrid = document.querySelector(".impact-grid");
  const impactCounters = Array.from(document.querySelectorAll("[data-impact-count]"));

  if (
    impactGrid &&
    impactCounters.length > 0 &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
    "IntersectionObserver" in window
  ) {
    const numberFormat = new Intl.NumberFormat("en-US");
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) {
        return;
      }

      observer.disconnect();
      const duration = 1600;
      const startedAt = performance.now();

      const animate = (currentTime) => {
        const progress = Math.min((currentTime - startedAt) / duration, 1);
        const easedProgress = 1 - Math.pow(1 - progress, 3);

        impactCounters.forEach((counter) => {
          const target = Number(counter.dataset.impactCount);
          const count = Math.round(target * easedProgress);
          counter.textContent = `${numberFormat.format(count)}${counter.dataset.impactSuffix || ""}`;
        });

        if (progress < 1) {
          window.requestAnimationFrame(animate);
        }
      };

      window.requestAnimationFrame(animate);
    }, { threshold: 0.2 });

    observer.observe(impactGrid);
  }

  document.querySelectorAll("[data-hero-carousel]").forEach((carousel) => {
    const slides = Array.from(carousel.querySelectorAll("[data-hero-slide]"));
    const hero = carousel.parentElement;
    const controls = hero.querySelector("[data-hero-controls]");
    const heroTitle = hero.querySelector("#hero-title");
    const heroLead = hero.querySelector(".hero__lead");

    if (!controls || slides.length < 2) {
      return;
    }

    const toggleButton = controls.querySelector("[data-carousel-toggle]");
    const previousButton = controls.querySelector("[data-carousel-previous]");
    const nextButton = controls.querySelector("[data-carousel-next]");
    const indicatorGroup = controls.querySelector(".hero__carousel-indicators");
    const status = controls.querySelector("[data-carousel-status]");
    let activeIndex = Math.max(0, slides.findIndex((slide) => !slide.hidden));
    let rotationPaused = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let focusPaused = false;
    let pointerActivated = false;
    let rotationTimer = null;
    const slideImagesReady = slides.map((slide) => {
      const image = slide.querySelector("img");
      if (!image) return Promise.resolve();
      image.loading = "eager";
      const loaded = image.complete
        ? Promise.resolve()
        : new Promise((resolve) => {
            image.addEventListener("load", resolve, { once: true });
            image.addEventListener("error", resolve, { once: true });
          });
      return loaded.then(() => (typeof image.decode === "function" ? image.decode().catch(() => {}) : undefined));
    });
    const indicators = slides.map((slide, index) => {
      const indicator = document.createElement("button");
      indicator.className = "hero__carousel-indicator";
      indicator.type = "button";
      indicator.dataset.carouselTo = String(index);
      indicator.setAttribute("aria-label", `Show image ${index + 1} of ${slides.length}`);
      indicator.setAttribute("aria-pressed", "false");
      indicatorGroup.append(indicator);
      return indicator;
    });

    const showSlide = (index) => {
      const previousImage = slides[activeIndex]?.querySelector("img");
      if (previousImage) {
        const previousSource = previousImage.currentSrc || previousImage.src;
        carousel.style.backgroundImage = `url("${previousSource}")`;
        carousel.style.backgroundSize = "cover";
        carousel.style.backgroundPosition = "center 43%";
      }
      activeIndex = (index + slides.length) % slides.length;
      if (heroTitle && slides[activeIndex].dataset.heroTitle) heroTitle.textContent = slides[activeIndex].dataset.heroTitle;
      if (heroLead && slides[activeIndex].dataset.heroLead) heroLead.textContent = slides[activeIndex].dataset.heroLead;

      slides.forEach((slide, slideIndex) => {
        const isActive = slideIndex === activeIndex;
        slide.hidden = !isActive;
        slide.setAttribute("aria-hidden", String(!isActive));
      });

      indicators.forEach((indicator, indicatorIndex) => {
        indicator.setAttribute("aria-pressed", String(indicatorIndex === activeIndex));
      });

      if (status) {
        status.textContent = `Image ${activeIndex + 1} of ${slides.length}`;
      }
    };

    const updateRotation = () => {
      if (rotationTimer !== null) {
        window.clearTimeout(rotationTimer);
        rotationTimer = null;
      }

      const isRotating = !rotationPaused && !focusPaused;
      const needsExplicitStart = rotationPaused || focusPaused;
      toggleButton.textContent = needsExplicitStart ? "Play" : "Pause";
      toggleButton.setAttribute(
        "aria-label",
        needsExplicitStart ? "Start automatic slide rotation" : "Pause automatic slide rotation"
      );

      if (status) {
        status.setAttribute("aria-live", isRotating ? "off" : "polite");
      }

      if (isRotating) {
        rotationTimer = window.setTimeout(() => {
          const nextIndex = (activeIndex + 1) % slides.length;
          slideImagesReady[nextIndex].then(() => {
            if (rotationPaused || focusPaused) {
              updateRotation();
              return;
            }
            showSlide(nextIndex);
            updateRotation();
          });
        }, 5000);
      }
    };

    toggleButton.addEventListener("click", () => {
      if (rotationPaused || focusPaused) {
        rotationPaused = false;
        focusPaused = false;
      } else {
        rotationPaused = true;
      }
      updateRotation();
    });

    controls.addEventListener("pointerdown", () => {
      pointerActivated = true;
    });
    controls.addEventListener("pointerup", () => {
      pointerActivated = false;
    });
    controls.addEventListener("pointercancel", () => {
      pointerActivated = false;
    });
    previousButton.addEventListener("click", () => {
      showSlide(activeIndex - 1);
      updateRotation();
    });
    nextButton.addEventListener("click", () => {
      showSlide(activeIndex + 1);
      updateRotation();
    });
    indicators.forEach((indicator) => {
      indicator.addEventListener("click", () => {
        showSlide(Number(indicator.dataset.carouselTo));
        updateRotation();
      });
    });

    controls.addEventListener("focusin", () => {
      if (!pointerActivated && !rotationPaused) {
        focusPaused = true;
        updateRotation();
      }
    });
    showSlide(activeIndex);
    controls.hidden = false;
    updateRotation();
  });

  const galleryRoot = document.querySelector("[data-vfn-gallery]");
  if (galleryRoot) {
    const section = galleryRoot.closest(".vfn-gallery-section");
    const filters = section?.querySelector("[data-gallery-filters]");
    const filterButtons = Array.from(filters?.querySelectorAll("[data-gallery-filter]") || []);
    const items = Array.from(galleryRoot.querySelectorAll("[data-gallery-item]"));
    const status = section?.querySelector("[data-gallery-status]");
    const emptyMessage = section?.querySelector("[data-gallery-empty]");
    let activeFilter = "all";

    const visibleGalleryItems = () => items.filter((item) => !item.hidden);
    const setFilter = (filter) => {
      activeFilter = filter;
      let visibleCount = 0;

      items.forEach((item) => {
        const isVisible = filter === "all" || item.dataset.category === filter;
        item.hidden = !isVisible;
        visibleCount += Number(isVisible);
      });

      filterButtons.forEach((button) => {
        button.setAttribute("aria-pressed", String(button.dataset.galleryFilter === filter));
      });

      if (status) {
        status.textContent = `${visibleCount} ${visibleCount === 1 ? "photo" : "photos"} shown`;
      }

      if (emptyMessage) {
        emptyMessage.hidden = visibleCount !== 0;
      }
    };

    if (filters && filterButtons.length > 0) {
      filters.hidden = false;
      filterButtons.forEach((button) => {
        button.addEventListener("click", () => setFilter(button.dataset.galleryFilter || "all"));
      });
      setFilter(activeFilter);
    }

    const dialog = document.querySelector("[data-gallery-dialog]");
    const dialogImage = dialog?.querySelector("[data-gallery-lightbox-image]");
    const dialogCaption = dialog?.querySelector("[data-gallery-lightbox-caption]");
    const dialogCount = dialog?.querySelector("[data-gallery-lightbox-count]");
    const closeButton = dialog?.querySelector("[data-gallery-close]");
    const previousButton = dialog?.querySelector("[data-gallery-previous]");
    const nextButton = dialog?.querySelector("[data-gallery-next]");

    if (
      dialog &&
      typeof dialog.showModal === "function" &&
      dialogImage &&
      dialogCaption &&
      dialogCount
    ) {
      let activeImages = [];
      let activeImageIndex = 0;

      const showLightboxImage = () => {
        if (activeImages.length === 0) {
          return;
        }

        activeImageIndex = (activeImageIndex + activeImages.length) % activeImages.length;
        const item = activeImages[activeImageIndex];
        const link = item.querySelector("[data-gallery-open]");
        const image = link?.querySelector("img");

        if (!link || !image) {
          return;
        }

        dialogImage.src = image.currentSrc || image.src;
        dialogImage.alt = image.alt;
        dialogCaption.textContent = item.querySelector("figcaption")?.innerText.trim().replace(/\s+/g, " ") || image.alt;
        dialogCount.textContent = `${activeImageIndex + 1} of ${activeImages.length}`;
      };

      items.forEach((item) => {
        const link = item.querySelector("[data-gallery-open]");
        link?.addEventListener("click", (event) => {
          event.preventDefault();
          activeImages = visibleGalleryItems();
          activeImageIndex = activeImages.indexOf(item);
          showLightboxImage();
          dialog.showModal();
          closeButton?.focus();
        });
      });

      previousButton?.addEventListener("click", () => {
        activeImageIndex -= 1;
        showLightboxImage();
      });

      nextButton?.addEventListener("click", () => {
        activeImageIndex += 1;
        showLightboxImage();
      });

      closeButton?.addEventListener("click", () => dialog.close());
      dialog.addEventListener("click", (event) => {
        if (event.target === dialog) {
          dialog.close();
        }
      });
      dialog.addEventListener("keydown", (event) => {
        if (event.key === "ArrowLeft") {
          activeImageIndex -= 1;
          showLightboxImage();
        } else if (event.key === "ArrowRight") {
          activeImageIndex += 1;
          showLightboxImage();
        }
      });
    }
  }
});
