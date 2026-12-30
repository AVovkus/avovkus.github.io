(function () {
  "use strict";

  var store = window.LubeAvtoStore;
  var FUEL_TO_TYPE = {
    "Бензин": "petrol",
    "Газ + Бензин": "petrol",
    "Дизель": "diesel",
    "Електро": "electric",
    "Гібрид": "hybrid"
  };

  function resolveFuelOption(rawFuel) {
    var raw = String(rawFuel || "").trim();
    if (FUEL_TO_TYPE[raw]) return raw;
    var f = raw.toLowerCase();
    if (!f) return "Бензин";
    if (f.indexOf("гібрид") !== -1 || f.indexOf("hybrid") !== -1 || f.indexOf("phev") !== -1) return "Гібрид";
    if (f.indexOf("електр") !== -1 || f.indexOf("electric") !== -1) return "Електро";
    if (f.indexOf("дизел") !== -1 || f.indexOf("diesel") !== -1) return "Дизель";
    if (
      f.indexOf("газ") !== -1 ||
      /\b(lpg|cng|lng)\b|propane|methane|natural gas|liquefied petroleum|compressed natural|bi-?fuel/.test(f)
    ) {
      return "Газ + Бензин";
    }
    return "Бензин";
  }

  var state = {
    config: null,
    cars: [],
    photos: [],
    coverIndex: 0,
    uploadingCount: 0,
    isSavingCar: false,
    editingOriginalPriceUsd: null,
    editingOriginalOldPriceUsd: null,
    listFilters: {
      brand: "all",
      body: "all",
      fuel: "all",
      status: "all",
      yearMin: 0,
      yearMax: 0,
      priceMin: 0,
      priceMax: 0,
      yearTouched: false,
      priceTouched: false,
      sort: "default"
    },
    listBounds: {
      minYear: 2010,
      maxYear: 2026,
      minPrice: 0,
      maxPrice: 50000
    },
    archiveFilters: {
      brand: "all",
      reason: "all",
      fuel: "all",
      sort: "default"
    },
    analyticsDays: 30,
    analyticsLoading: false,
    analyticsLoaded: false,
    analyticsData: null,
    carViewsMap: {},
    carViewsSupported: false,
    carViewsLoaded: false
  };

  var els = {};

  function showToast(msg) {
    if (!els.toast) return;
    els.toast.textContent = msg;
    els.toast.hidden = false;
    clearTimeout(showToast._t);
    showToast._t = setTimeout(function () {
      els.toast.hidden = true;
    }, 3200);
  }

  function cacheElements() {
    els.modePill = document.getElementById("mode-pill");
    els.logoutBtn = document.getElementById("logout-btn");
    els.loginView = document.getElementById("login-view");
    els.dashboardView = document.getElementById("dashboard-view");
    els.loginForm = document.getElementById("login-form");
    els.loginEmailWrap = document.getElementById("login-email-wrap");
    els.loginEmail = document.getElementById("login-email");
    els.loginPassword = document.getElementById("login-password");
    els.loginRemember = document.getElementById("login-remember");
    els.loginSubmitBtn = document.getElementById("login-submit-btn");
    els.loginLocalHint = document.getElementById("login-local-hint");
    els.loginError = document.getElementById("login-error");

    els.tabs = document.querySelectorAll(".admin-tab");
    els.tabCarsCount = document.getElementById("tab-cars-count");
    els.tabArchiveCount = document.getElementById("tab-archive-count");
    els.panelCars = document.getElementById("panel-cars");
    els.panelArchive = document.getElementById("panel-archive");
    els.panelAnalytics = document.getElementById("panel-analytics");
    els.panelSettings = document.getElementById("panel-settings");
    els.panelDeploy = document.getElementById("panel-deploy");

    els.analyticsStatusText = document.getElementById("analytics-status-text");
    els.analyticsPeriodGroup = document.getElementById("analytics-period-group");
    els.analyticsRefreshBtn = document.getElementById("analytics-refresh-btn");
    els.analyticsResetBtn = document.getElementById("analytics-reset-btn");
    els.analyticsIgnoreSelf = document.getElementById("analytics-ignore-self");
    els.analyticsSetupBox = document.getElementById("analytics-setup-box");
    els.analyticsSetupDesc = document.getElementById("analytics-setup-desc");
    els.analyticsCopySqlBtn = document.getElementById("analytics-copy-sql-btn");
    els.analyticsContent = document.getElementById("analytics-content");
    els.analyticsOverviewStrip = document.getElementById("analytics-overview-strip");
    els.analyticsKpiVisitors = document.getElementById("analytics-kpi-visitors");
    els.analyticsKpiVisitorsMeta = document.getElementById("analytics-kpi-visitors-meta");
    els.analyticsKpiSessions = document.getElementById("analytics-kpi-sessions");
    els.analyticsKpiSessionsMeta = document.getElementById("analytics-kpi-sessions-meta");
    els.analyticsKpiViews = document.getElementById("analytics-kpi-views");
    els.analyticsKpiViewsMeta = document.getElementById("analytics-kpi-views-meta");
    els.analyticsKpiContacts = document.getElementById("analytics-kpi-contacts");
    els.analyticsKpiContactsMeta = document.getElementById("analytics-kpi-contacts-meta");
    els.analyticsChartTitle = document.getElementById("analytics-chart-title");
    els.analyticsDailyChart = document.getElementById("analytics-daily-chart");
    els.analyticsTopCars = document.getElementById("analytics-top-cars");
    els.analyticsPagesList = document.getElementById("analytics-pages-list");
    els.analyticsDevicesList = document.getElementById("analytics-devices-list");
    els.analyticsSourcesList = document.getElementById("analytics-sources-list");
    els.adminViewsSqlBanner = document.getElementById("admin-views-sql-banner");
    els.adminCopyViewsSqlBtn = document.getElementById("admin-copy-views-sql-btn");
    els.adminRecheckViewsBtn = document.getElementById("admin-recheck-views-btn");

    els.carForm = document.getElementById("car-form");
    els.carFormTitle = document.getElementById("car-form-title");
    els.carFormCancel = document.getElementById("car-form-cancel");
    els.carId = document.getElementById("car-id");
    els.carImportInput = document.getElementById("car-import-input");
    els.carImportBtn = document.getElementById("car-import-btn");
    els.carImportHint = document.getElementById("car-import-hint");
    els.carBrand = document.getElementById("car-brand");
    els.carModel = document.getElementById("car-model");
    els.brandCombobox = document.getElementById("brand-combobox");
    els.brandTrigger = document.getElementById("brand-trigger");
    els.brandTriggerText = document.getElementById("brand-trigger-text");
    els.brandPopover = document.getElementById("brand-popover");
    els.brandSearch = document.getElementById("brand-search");
    els.brandList = document.getElementById("brand-list");
    els.brandAddRow = document.getElementById("brand-add-row");
    els.brandAddBtn = document.getElementById("brand-add-btn");
    els.modelCombobox = document.getElementById("model-combobox");
    els.modelTrigger = document.getElementById("model-trigger");
    els.modelTriggerText = document.getElementById("model-trigger-text");
    els.modelPopover = document.getElementById("model-popover");
    els.modelSearch = document.getElementById("model-search");
    els.modelList = document.getElementById("model-list");
    els.modelAddRow = document.getElementById("model-add-row");
    els.modelAddBtn = document.getElementById("model-add-btn");
    els.carTitle = document.getElementById("car-title");
    els.carYear = document.getElementById("car-year");
    els.carMileage = document.getElementById("car-mileage");
    els.carPrice = document.getElementById("car-price");
    els.carOldPrice = document.getElementById("car-old-price");
    els.carDiscountPreview = document.getElementById("car-discount-preview");
    els.carFuel = document.getElementById("car-fuel");
    els.carStatus = document.getElementById("car-status");
    els.carEngineLabel = document.getElementById("car-engine-label");
    els.carVehicleType = document.getElementById("car-vehicle-type");
    els.carTransmission = document.getElementById("car-transmission");
    els.carDrive = document.getElementById("car-drive");
    els.carBodyType = document.getElementById("car-body-type");
    els.bodyTypeCombobox = document.getElementById("body-type-combobox");
    els.bodyTypeTrigger = document.getElementById("body-type-trigger");
    els.bodyTypeTriggerText = document.getElementById("body-type-trigger-text");
    els.bodyTypePopover = document.getElementById("body-type-popover");
    els.bodyTypeSearch = document.getElementById("body-type-search");
    els.bodyTypeList = document.getElementById("body-type-list");
    els.bodyTypeAddRow = document.getElementById("body-type-add-row");
    els.bodyTypeAddBtn = document.getElementById("body-type-add-btn");
    els.carColor = document.getElementById("car-color");
    els.carDesc = document.getElementById("car-desc");
    els.carPhotosInput = document.getElementById("car-photos-input");
    els.carPhotoUrl = document.getElementById("car-photo-url");
    els.addPhotoUrlBtn = document.getElementById("add-photo-url-btn");
    els.carPhotosPreview = document.getElementById("car-photos-preview");
    els.carSubmitBtn = document.getElementById("car-submit-btn");

    els.carsSearch = document.getElementById("admin-cars-search");
    els.filterBrand = document.getElementById("admin-filter-brand");
    els.filterBody = document.getElementById("admin-filter-body");
    els.filterFuel = document.getElementById("admin-filter-fuel");
    els.filterStatus = document.getElementById("admin-filter-status");
    els.filterYearSlot = document.getElementById("admin-filter-year-slot");
    els.filterYearFrom = document.getElementById("admin-filter-year-from");
    els.filterYearTo = document.getElementById("admin-filter-year-to");
    els.filterYearFill = document.getElementById("admin-filter-year-fill");
    els.filterYearMin = document.getElementById("admin-filter-year-min");
    els.filterYearMax = document.getElementById("admin-filter-year-max");
    els.filterPriceSlot = document.getElementById("admin-filter-price-slot");
    els.filterPriceFrom = document.getElementById("admin-filter-price-from");
    els.filterPriceTo = document.getElementById("admin-filter-price-to");
    els.filterPriceFill = document.getElementById("admin-filter-price-fill");
    els.filterPriceMin = document.getElementById("admin-filter-price-min");
    els.filterPriceMax = document.getElementById("admin-filter-price-max");
    els.filterSort = document.getElementById("admin-filter-sort");
    els.carsCount = document.getElementById("admin-cars-count");
    els.resetFiltersBtn = document.getElementById("admin-reset-filters-btn");
    els.carsList = document.getElementById("admin-cars-list");

    els.archiveSearch = document.getElementById("admin-archive-search");
    els.archiveFilterBrand = document.getElementById("archive-filter-brand");
    els.archiveFilterReason = document.getElementById("archive-filter-reason");
    els.archiveFilterFuel = document.getElementById("archive-filter-fuel");
    els.archiveFilterSort = document.getElementById("archive-filter-sort");
    els.archiveCount = document.getElementById("admin-archive-count");
    els.archiveResetFiltersBtn = document.getElementById("archive-reset-filters-btn");
    els.archiveList = document.getElementById("admin-archive-list");

    els.settingsForm = document.getElementById("settings-form");
    els.setPhoneDisplay = document.getElementById("set-phone-display");
    els.setPhoneHref = document.getElementById("set-phone-href");
    els.setPhone2Display = document.getElementById("set-phone2-display");
    els.setPhone2Href = document.getElementById("set-phone2-href");
    els.setTelegramUrl = document.getElementById("set-telegram-url");
    els.setWorkHours = document.getElementById("set-work-hours");
    els.setCity = document.getElementById("set-city");
    els.setRateUsd = document.getElementById("set-rate-usd");
    els.setRateEur = document.getElementById("set-rate-eur");
    els.setRatesAutoSync = document.getElementById("set-rates-auto-sync");
    els.ratesSyncStatus = document.getElementById("rates-sync-status");
    els.syncNbuRatesBtn = document.getElementById("sync-nbu-rates-btn");
    els.localPassSetting = document.getElementById("local-pass-setting");
    els.setLocalPassword = document.getElementById("set-local-password");

    els.exportDataJsBtn = document.getElementById("export-data-js-btn");
    els.resetLocalBtn = document.getElementById("reset-local-btn");
    els.syncCloudBtn = document.getElementById("sync-cloud-btn");
    els.cleanupStorageBtn = document.getElementById("cleanup-storage-btn");
    els.cloudStatusText = document.getElementById("cloud-status-text");
    els.cloudErrorBanner = document.getElementById("admin-cloud-error-banner");
    els.retryCloudBtn = document.getElementById("admin-retry-cloud-btn");
    els.toast = document.getElementById("admin-toast");
  }

  function formatBytesMb(bytes) {
    return ((Number(bytes) || 0) / (1024 * 1024)).toFixed(1) + " МБ";
  }

  function isAdminStatusArchived(status) {
    if (store && typeof store.isArchivedStatus === "function") {
      return store.isArchivedStatus(status);
    }
    var st = String(status || "").trim().toLowerCase();
    return st === "архів" || st === "продано";
  }

  function isAdminCarArchived(car) {
    if (store && typeof store.isArchivedCar === "function") {
      return store.isArchivedCar(car);
    }
    return Boolean(car && (car.isArchived || isAdminStatusArchived(car.status)));
  }

  function getActiveAdminCars() {
    return (Array.isArray(state.cars) ? state.cars : []).filter(function (c) {
      return !isAdminCarArchived(c);
    });
  }

  function getArchivedAdminCars() {
    return (Array.isArray(state.cars) ? state.cars : []).filter(isAdminCarArchived);
  }

  function activateAdminTab(target) {
    if (!els.tabs) return;
    els.tabs.forEach(function (t) {
      var active = t.getAttribute("data-tab") === target;
      t.classList.toggle("is-active", active);
      t.setAttribute("aria-selected", String(active));
    });
    if (els.panelCars) els.panelCars.hidden = target !== "cars";
    if (els.panelArchive) els.panelArchive.hidden = target !== "archive";
    if (els.panelAnalytics) els.panelAnalytics.hidden = target !== "analytics";
    if (els.panelSettings) els.panelSettings.hidden = target !== "settings";
    if (els.panelDeploy) els.panelDeploy.hidden = target !== "deploy";
    if (target === "analytics") {
      fetchSiteAnalytics(false);
    }
  }

  function updateSubmitBtnState() {
    if (!els.carSubmitBtn) return;
    if (state.isSavingCar) {
      els.carSubmitBtn.disabled = true;
      els.carSubmitBtn.textContent = "Збереження авто...";
    } else if (state.uploadingCount > 0) {
      els.carSubmitBtn.disabled = true;
      els.carSubmitBtn.textContent = "Завантаження медіа...";
    } else {
      els.carSubmitBtn.disabled = false;
      els.carSubmitBtn.textContent = isAdminStatusArchived(els.carStatus && els.carStatus.value)
        ? "Зберегти авто в архів"
        : "Зберегти авто на майданчик";
    }
  }

  function handleActionError(prefix, err) {
    if (err && (err.code === "AUTH_EXPIRED" || err.code === "ACCESS_DENIED")) {
      showLogin();
      showToast(err.message);
      return;
    }
    showToast(prefix + (err && err.message ? err.message : "Невідома помилка"));
  }

  function updateModeUi() {
    var sb = store.getSupabaseConfig();
    if (sb.configured) {
      els.modePill.textContent = "Хмара Supabase";
      els.modePill.classList.add("is-cloud");
      els.loginEmailWrap.hidden = false;
      els.loginEmail.required = true;
      els.loginLocalHint.hidden = true;
      els.localPassSetting.hidden = true;
      els.resetLocalBtn.hidden = true;
      if (els.syncCloudBtn) els.syncCloudBtn.hidden = true;
      if (els.cleanupStorageBtn) els.cleanupStorageBtn.hidden = false;
      if (els.syncNbuRatesBtn) els.syncNbuRatesBtn.hidden = false;
      els.cloudStatusText.textContent =
        "Підключено Supabase (" + sb.url + "). Усі зміни синхронізуються миттєво для всіх відвідувачів.";
    } else {
      els.modePill.textContent = "Локальний режим";
      els.modePill.classList.remove("is-cloud");
      els.loginEmailWrap.hidden = true;
      els.loginEmail.required = false;
      if (els.loginLocalHint) {
        els.loginLocalHint.textContent = store.getLocalPassword && store.getLocalPassword()
          ? "Локальний офлайн-режим (localhost): введіть ваш локальний пароль."
          : "Локальний офлайн-режим (localhost): введіть пароль від 6 символів, щоб задати його для цього браузера.";
        els.loginLocalHint.hidden = false;
      }
      els.localPassSetting.hidden = false;
      els.resetLocalBtn.hidden = false;
      if (els.syncCloudBtn) els.syncCloudBtn.hidden = true;
      if (els.cleanupStorageBtn) els.cleanupStorageBtn.hidden = true;
      if (els.syncNbuRatesBtn) els.syncNbuRatesBtn.hidden = true;
    }
  }

  function isVideo(src) {
    return Boolean(store && typeof store.isVideoUrl === "function" && store.isVideoUrl(src));
  }

  function findFirstPhotoIndex(list) {
    for (var i = 0; i < list.length; i++) {
      if (!isVideo(list[i])) return i;
    }
    return -1;
  }

  var draggedPhotoIndex = -1;

  function movePhotoItem(fromIdx, toIdx) {
    if (
      fromIdx === toIdx ||
      fromIdx < 0 ||
      toIdx < 0 ||
      fromIdx >= state.photos.length ||
      toIdx >= state.photos.length
    ) {
      return;
    }
    var moved = state.photos.splice(fromIdx, 1)[0];
    state.photos.splice(toIdx, 0, moved);

    if (state.coverIndex === fromIdx) {
      state.coverIndex = toIdx;
    } else if (fromIdx < state.coverIndex && state.coverIndex <= toIdx) {
      state.coverIndex -= 1;
    } else if (toIdx <= state.coverIndex && state.coverIndex < fromIdx) {
      state.coverIndex += 1;
    }
    renderPhotoPreviews();
  }

  function clearPhotoDragClasses() {
    var nodes = Array.prototype.slice.call(els.carPhotosPreview.children || []);
    nodes.forEach(function (node) {
      node.classList.remove("is-dragging");
      node.classList.remove("is-drag-over");
    });
  }

  function renderPhotoPreviews() {
    els.carPhotosPreview.innerHTML = "";
    if (isVideo(state.photos[state.coverIndex])) {
      var firstImgIdx = findFirstPhotoIndex(state.photos);
      if (firstImgIdx >= 0) state.coverIndex = firstImgIdx;
    }

    state.photos.forEach(function (src, idx) {
      var videoItem = isVideo(src);
      var ytThumb = videoItem && store.getYouTubeThumbUrl ? store.getYouTubeThumbUrl(src) : null;
      var wrap = document.createElement("div");
      wrap.className = "photo-thumb" + (!videoItem && idx === state.coverIndex ? " is-cover" : "");
      wrap.draggable = true;
      wrap.setAttribute("data-index", String(idx));
      wrap.title = "Перетягніть мишкою або змініть порядок стрілками ◀ ▶";

      wrap.addEventListener("dragstart", function (e) {
        if (e.target && e.target.tagName === "BUTTON") {
          if (e.preventDefault) e.preventDefault();
          return;
        }
        draggedPhotoIndex = idx;
        wrap.classList.add("is-dragging");
        if (e.dataTransfer) {
          e.dataTransfer.effectAllowed = "move";
          try {
            e.dataTransfer.setData("text/plain", String(idx));
          } catch (err) {}
        }
      });

      wrap.addEventListener("dragover", function (e) {
        if (draggedPhotoIndex < 0 || draggedPhotoIndex === idx) return;
        if (e.preventDefault) e.preventDefault();
        if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
        wrap.classList.add("is-drag-over");
      });

      wrap.addEventListener("dragleave", function () {
        wrap.classList.remove("is-drag-over");
      });

      wrap.addEventListener("drop", function (e) {
        if (e.preventDefault) e.preventDefault();
        wrap.classList.remove("is-drag-over");
        var fromIdx = draggedPhotoIndex;
        if (fromIdx < 0 && e.dataTransfer) {
          var raw = e.dataTransfer.getData("text/plain");
          if (raw !== "") fromIdx = Number(raw);
        }
        draggedPhotoIndex = -1;
        clearPhotoDragClasses();
        if (fromIdx >= 0 && !isNaN(fromIdx)) {
          movePhotoItem(fromIdx, idx);
        }
      });

      wrap.addEventListener("dragend", function () {
        draggedPhotoIndex = -1;
        clearPhotoDragClasses();
      });

      if (videoItem && !ytThumb) {
        var videoEl = document.createElement("video");
        videoEl.src =
          src.indexOf("#") === -1 && src.indexOf("data:") !== 0 && src.indexOf("blob:") !== 0
            ? src + "#t=0.001"
            : src;
        videoEl.muted = true;
        videoEl.playsInline = true;
        videoEl.preload = "metadata";
        videoEl.draggable = false;
        wrap.appendChild(videoEl);
      } else {
        var img = document.createElement("img");
        img.src = ytThumb || src;
        img.alt = (videoItem ? "Відео авто " : "Фото авто ") + (idx + 1);
        img.draggable = false;
        wrap.appendChild(img);
      }

      if (videoItem) {
        var badge = document.createElement("span");
        badge.className = "photo-thumb__badge";
        badge.textContent = ytThumb ? "▶ YouTube" : "▶ Відео";
        wrap.appendChild(badge);
      }

      var bar = document.createElement("div");
      bar.className = "photo-thumb__actions";

      if (videoItem) {
        var typeTag = document.createElement("span");
        typeTag.className = "thumb-btn";
        typeTag.textContent = "Відеофайл";
        bar.appendChild(typeTag);
      } else {
        var coverBtn = document.createElement("button");
        coverBtn.type = "button";
        coverBtn.className = "thumb-btn thumb-btn--cover";
        coverBtn.textContent = idx === state.coverIndex ? "★ Головне" : "Зробити гол.";
        coverBtn.addEventListener("click", function (e) {
          if (e && e.stopPropagation) e.stopPropagation();
          state.coverIndex = idx;
          renderPhotoPreviews();
        });
        bar.appendChild(coverBtn);
      }

      var delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "thumb-btn thumb-btn--del";
      delBtn.textContent = "✕";
      delBtn.title = "Видалити медіа";
      delBtn.setAttribute("aria-label", "Видалити " + (videoItem ? "відео " : "фото ") + (idx + 1));
      delBtn.addEventListener("click", function (e) {
        if (e && e.stopPropagation) e.stopPropagation();
        state.photos.splice(idx, 1);
        if (idx < state.coverIndex) {
          state.coverIndex -= 1;
        } else if (idx === state.coverIndex || state.coverIndex >= state.photos.length) {
          var nextImgIdx = findFirstPhotoIndex(state.photos);
          state.coverIndex = nextImgIdx >= 0 ? nextImgIdx : 0;
        } else if (isVideo(state.photos[state.coverIndex])) {
          var fallbackImgIdx = findFirstPhotoIndex(state.photos);
          state.coverIndex = fallbackImgIdx >= 0 ? fallbackImgIdx : 0;
        }
        renderPhotoPreviews();
      });

      bar.appendChild(delBtn);
      wrap.appendChild(bar);

      if (state.photos.length > 1) {
        var moveBar = document.createElement("div");
        moveBar.className = "photo-thumb__move";

        var leftBtn = document.createElement("button");
        leftBtn.type = "button";
        leftBtn.className = "thumb-move-btn";
        leftBtn.textContent = "◀";
        leftBtn.title = "Перемістити лівіше";
        leftBtn.setAttribute("aria-label", "Перемістити фото лівіше");
        leftBtn.disabled = idx === 0;
        leftBtn.addEventListener("click", function (e) {
          if (e && e.stopPropagation) e.stopPropagation();
          movePhotoItem(idx, idx - 1);
        });

        var rightBtn = document.createElement("button");
        rightBtn.type = "button";
        rightBtn.className = "thumb-move-btn";
        rightBtn.textContent = "▶";
        rightBtn.title = "Перемістити правіше";
        rightBtn.setAttribute("aria-label", "Перемістити фото правіше");
        rightBtn.disabled = idx === state.photos.length - 1;
        rightBtn.addEventListener("click", function (e) {
          if (e && e.stopPropagation) e.stopPropagation();
          movePhotoItem(idx, idx + 1);
        });

        moveBar.appendChild(leftBtn);
        moveBar.appendChild(rightBtn);
        wrap.appendChild(moveBar);
      }

      els.carPhotosPreview.appendChild(wrap);
    });
  }

  function formatAdminUsd(num) {
    return String(Math.round(Number(num) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " $";
  }

  function parseOptionalPrice(raw) {
    var trimmed = String(raw == null ? "" : raw).trim();
    if (!trimmed) return null;
    var val = Number(trimmed);
    return !isNaN(val) && val > 0 ? val : null;
  }

  function resolveCarPricing() {
    var nextPrice = Number(els.carPrice && els.carPrice.value) || 0;
    var manualOldRaw = parseOptionalPrice(els.carOldPrice ? els.carOldPrice.value : "");
    var editingId = els.carId ? String(els.carId.value || "").trim() : "";
    var origPrice = state.editingOriginalPriceUsd;
    var origOldPrice = state.editingOriginalOldPriceUsd;

    var oldPriceEditedManually = editingId
      ? manualOldRaw !== origOldPrice
      : manualOldRaw != null;

    var resolvedOld = manualOldRaw;
    var isAutoAssigned = false;

    if (editingId && !oldPriceEditedManually && origPrice > 0 && nextPrice > 0) {
      if (nextPrice < origPrice) {
        resolvedOld = origPrice;
        isAutoAssigned = true;
      } else if (nextPrice > origPrice) {
        resolvedOld = null;
      }
    }

    if (!(resolvedOld != null && resolvedOld > nextPrice && nextPrice > 0)) {
      resolvedOld = null;
      isAutoAssigned = false;
    }

    return {
      priceUsd: nextPrice,
      oldPriceUsd: resolvedOld,
      isAutoAssigned: isAutoAssigned
    };
  }

  function updateDiscountPreview() {
    if (!els.carDiscountPreview) return;
    var pricing = resolveCarPricing();
    els.carDiscountPreview.innerHTML = "";
    if (!pricing.oldPriceUsd) {
      els.carDiscountPreview.hidden = true;
      return;
    }

    var prefix = pricing.isAutoAssigned
      ? "Автоматично покаже знижку: "
      : "На сайті покаже зі знижкою: ";
    var strike = document.createElement("s");
    strike.textContent = formatAdminUsd(pricing.oldPriceUsd);
    var savings = formatAdminUsd(pricing.oldPriceUsd - pricing.priceUsd);

    els.carDiscountPreview.appendChild(document.createTextNode(prefix));
    els.carDiscountPreview.appendChild(strike);
    els.carDiscountPreview.appendChild(
      document.createTextNode(" → " + formatAdminUsd(pricing.priceUsd) + " (знижка " + savings + ")")
    );
    els.carDiscountPreview.hidden = false;
  }

  var brandCombo = null;
  var modelCombo = null;
  var bodyTypeCombo = null;
  var customBodyTypes = [];
  var adminCombos = [];

  var DEFAULT_BODY_TYPES = [
    "Седан",
    "Кросовер",
    "Універсал",
    "Хетчбек",
    "Мінівен",
    "Мікровен",
    "Бус",
    "Пікап",
    "Позашляховик",
    "Ліфтбек",
    "Купе",
    "Кабріолет",
    "Мікроавтобус",
    "Мотоцикл"
  ];

  function normalizeCatalogLabel(value) {
    return String(value || "").replace(/\s+/g, " ").trim();
  }

  function findCaseInsensitiveMatch(list, value) {
    var lower = normalizeCatalogLabel(value).toLowerCase();
    if (!lower || !Array.isArray(list)) return null;
    for (var i = 0; i < list.length; i++) {
      if (String(list[i] || "").toLowerCase() === lower) return list[i];
    }
    return null;
  }

  function findCatalogBrandKey(catalog, brand) {
    return findCaseInsensitiveMatch(Object.keys(catalog || {}), brand);
  }

  function mergeCatalogSources() {
    var args = Array.prototype.slice.call(arguments);
    var result = {};
    args.forEach(function (src) {
      if (!src || typeof src !== "object") return;
      if (store && typeof store.mergeCustomCatalog === "function") {
        result = store.mergeCustomCatalog(result, src);
      } else {
        Object.keys(src).forEach(function (k) {
          var existingKey = findCatalogBrandKey(result, k);
          var key = existingKey || normalizeCatalogLabel(k);
          if (!key) return;
          if (!Array.isArray(result[key])) result[key] = [];
          (Array.isArray(src[k]) ? src[k] : []).forEach(function (m) {
            var cleanModel = normalizeCatalogLabel(m);
            if (cleanModel && !findCaseInsensitiveMatch(result[key], cleanModel)) {
              result[key].push(cleanModel);
            }
          });
        });
      }
    });
    return result;
  }

  function getMergedVehicleCatalog() {
    var baseCatalog = window.LUBE_AVTO_VEHICLE_CATALOG || {};
    var customCatalog = state.config && state.config.customCatalog ? state.config.customCatalog : {};
    var carsCatalog = {};
    (Array.isArray(state.cars) ? state.cars : []).forEach(function (car) {
      var b = normalizeCatalogLabel(car && car.brand);
      var m = normalizeCatalogLabel(car && car.model);
      if (!b) return;
      if (!carsCatalog[b]) carsCatalog[b] = [];
      if (m && !findCaseInsensitiveMatch(carsCatalog[b], m)) {
        carsCatalog[b].push(m);
      }
    });
    return mergeCatalogSources(baseCatalog, customCatalog, carsCatalog);
  }

  function compareVehicleLabels(a, b) {
    return String(a || "").localeCompare(String(b || ""), "en", { sensitivity: "base", numeric: true });
  }

  function getSortedBrands() {
    var catalog = getMergedVehicleCatalog();
    return Object.keys(catalog).sort(compareVehicleLabels);
  }

  function getSortedModelsForBrand(brand) {
    var cleanBrand = normalizeCatalogLabel(brand);
    if (!cleanBrand) return [];
    var catalog = getMergedVehicleCatalog();
    var matchedKey = findCatalogBrandKey(catalog, cleanBrand);
    var models = matchedKey && Array.isArray(catalog[matchedKey]) ? catalog[matchedKey].slice() : [];
    return models.sort(compareVehicleLabels);
  }

  function capitalizeFirstLetter(text) {
    var clean = normalizeCatalogLabel(text);
    if (!clean) return "";
    return clean.charAt(0).toUpperCase() + clean.slice(1);
  }

  function getSortedBodyTypes() {
    var map = {};
    var addBody = function (raw) {
      var label = capitalizeFirstLetter(raw);
      var key = label.toLowerCase();
      if (key && !map[key]) map[key] = label;
    };

    DEFAULT_BODY_TYPES.forEach(addBody);
    (Array.isArray(state.cars) ? state.cars : []).forEach(function (car) {
      addBody(car && car.bodyType);
    });
    customBodyTypes.forEach(addBody);

    return Object.keys(map)
      .map(function (k) { return map[k]; })
      .sort(function (a, b) {
        return a.localeCompare(b, "uk", { sensitivity: "base" });
      });
  }

  function resolveBodyTypeValue(rawBody) {
    var clean = capitalizeFirstLetter(rawBody);
    if (!clean) return "";
    return findCaseInsensitiveMatch(getSortedBodyTypes(), clean) || clean;
  }

  function buildSettingsPayload(baseCfg, patch) {
    var cfg = baseCfg || {};
    var rates = cfg.rates || {};
    var customCatalog = mergeCatalogSources(cfg.customCatalog, patch && patch.customCatalog);
    var payload = {
      companyName: cfg.companyName || "Любе Авто Мостиська",
      city: cfg.city || "",
      addressNote: cfg.addressNote || "",
      workHours: cfg.workHours || "",
      phoneDisplay: cfg.phoneDisplay || "",
      phoneHref: cfg.phoneHref || "",
      phone2Display: cfg.phone2Display != null ? cfg.phone2Display : "",
      phone2Href: cfg.phone2Href != null ? cfg.phone2Href : "",
      telegramUsername: cfg.telegramUsername || "",
      telegramUrl: cfg.telegramUrl || "",
      rates: {
        usdToUah: Number(rates.usdToUah) || 44.93,
        eurToUsd: Number(rates.eurToUsd) || 1.11044
      },
      ratesAutoSync: cfg.ratesAutoSync !== false,
      ratesSource: cfg.ratesSource || "НБУ",
      ratesExchangeDate: cfg.ratesExchangeDate || "",
      ratesUpdatedAt: cfg.ratesUpdatedAt || "",
      customCatalog: customCatalog
    };

    if (patch && typeof patch === "object") {
      Object.keys(patch).forEach(function (key) {
        if (key === "customCatalog") return;
        if (key === "rates" && patch.rates && typeof patch.rates === "object") {
          payload.rates = {
            usdToUah: Number(patch.rates.usdToUah) || payload.rates.usdToUah,
            eurToUsd: Number(patch.rates.eurToUsd) || payload.rates.eurToUsd
          };
          return;
        }
        payload[key] = patch[key];
      });
    }
    return payload;
  }

  function persistCustomVehicleEntry(rawBrand, rawModel) {
    var brand = normalizeCatalogLabel(rawBrand);
    var model = normalizeCatalogLabel(rawModel);
    if (!brand) return Promise.resolve();

    var addPatch = {};
    addPatch[brand] = model ? [model] : [];
    var prevConfig = state.config || (store && store.getBaseConfig ? store.getBaseConfig() : {});
    var nextPayload = buildSettingsPayload(prevConfig, { customCatalog: addPatch });
    state.config = Object.assign({}, prevConfig, nextPayload);

    if (!store || typeof store.saveSettings !== "function") {
      return Promise.resolve();
    }
    return store.saveSettings(nextPayload);
  }

  var adminFilterSelects = [];

  function closeAllAdminFilterSelects(exceptPopover) {
    adminFilterSelects.forEach(function (cs) {
      if (cs.popover === exceptPopover) return;
      cs.popover.hidden = true;
      cs.trigger.setAttribute("aria-expanded", "false");
      if (cs.container) cs.container.classList.remove("is-dropdown-open");
    });
  }

  function closeAllAdminCombos(exceptCombo) {
    adminCombos.forEach(function (combo) {
      if (combo !== exceptCombo) combo.close();
    });
    if (!exceptCombo) {
      closeAllAdminFilterSelects(null);
    }
  }

  function createAdminCombobox(opts) {
    if (!opts || !opts.comboboxEl || !opts.triggerEl || !opts.hiddenInputEl) return null;

    var isDisabled = Boolean(opts.triggerEl.disabled);

    function syncTriggerDisplay() {
      var val = normalizeCatalogLabel(opts.hiddenInputEl.value);
      if (isDisabled) {
        opts.triggerTextEl.textContent = opts.disabledPlaceholder || opts.placeholder;
        opts.triggerEl.classList.add("is-placeholder", "is-disabled");
        opts.triggerEl.disabled = true;
        return;
      }
      opts.triggerEl.disabled = false;
      opts.triggerEl.classList.remove("is-disabled");
      if (val) {
        opts.triggerTextEl.textContent = val;
        opts.triggerEl.classList.remove("is-placeholder");
      } else {
        opts.triggerTextEl.textContent = opts.placeholder;
        opts.triggerEl.classList.add("is-placeholder");
      }
    }

    function close() {
      if (opts.popoverEl.hidden) return;
      opts.popoverEl.hidden = true;
      opts.triggerEl.setAttribute("aria-expanded", "false");
      opts.comboboxEl.classList.remove("is-dropdown-open");
      if (opts.searchInputEl && opts.searchPlaceholder) {
        opts.searchInputEl.placeholder = opts.searchPlaceholder;
      }
    }

    function render(queryText) {
      var items = opts.getItems() || [];
      var cleanQuery = normalizeCatalogLabel(queryText);
      var lowerQuery = cleanQuery.toLowerCase();
      var currentLower = normalizeCatalogLabel(opts.hiddenInputEl.value).toLowerCase();

      var filtered = items.filter(function (item) {
        if (!lowerQuery) return true;
        return String(item || "").toLowerCase().indexOf(lowerQuery) !== -1;
      });

      opts.listEl.innerHTML = "";
      if (filtered.length === 0) {
        var emptyLi = document.createElement("li");
        emptyLi.className = "admin-combo-empty";
        emptyLi.textContent = cleanQuery
          ? "Нічого не знайдено — додайте нижче"
          : (opts.emptyListText || "Список порожній — додайте новий запис нижче");
        opts.listEl.appendChild(emptyLi);
      } else {
        filtered.forEach(function (item) {
          var isSelected = Boolean(currentLower && String(item).toLowerCase() === currentLower);
          var li = document.createElement("li");
          li.className = "admin-combo-item" + (isSelected ? " is-selected" : "");
          li.setAttribute("role", "option");
          li.setAttribute("aria-selected", String(isSelected));

          var nameSpan = document.createElement("span");
          nameSpan.className = "admin-combo-item__name";
          nameSpan.textContent = item;
          li.appendChild(nameSpan);

          if (isSelected) {
            var checkSpan = document.createElement("span");
            checkSpan.className = "admin-combo-item__check";
            checkSpan.textContent = "✓";
            li.appendChild(checkSpan);
          }

          li.addEventListener("click", function () {
            selectValue(item);
          });
          opts.listEl.appendChild(li);
        });
      }

      var exactMatch = findCaseInsensitiveMatch(items, cleanQuery);
      if (opts.addRowEl && opts.addBtnEl) {
        if (cleanQuery && !exactMatch) {
          opts.addBtnEl.textContent = "+ Додати " + opts.entityLabelGenitive + " «" + cleanQuery + "»";
          opts.addBtnEl.setAttribute("data-mode", "create");
          opts.addRowEl.hidden = false;
        } else if (!cleanQuery) {
          opts.addBtnEl.textContent = opts.addEmptyBtnText || ("+ Додати нову " + opts.entityLabelAccusative + "...");
          opts.addBtnEl.setAttribute("data-mode", "focus");
          opts.addRowEl.hidden = false;
        } else {
          opts.addRowEl.hidden = true;
        }
      }

      return { filtered: filtered, exactMatch: exactMatch, cleanQuery: cleanQuery };
    }

    function selectValue(val) {
      var clean = normalizeCatalogLabel(val);
      var prev = normalizeCatalogLabel(opts.hiddenInputEl.value);
      opts.hiddenInputEl.value = clean;
      opts.triggerEl.classList.remove("is-invalid");
      syncTriggerDisplay();
      close();
      if (typeof opts.onSelect === "function") {
        opts.onSelect(clean, prev);
      }
    }

    function open() {
      if (isDisabled) return;
      closeAllAdminCombos(api);
      opts.popoverEl.hidden = false;
      opts.triggerEl.setAttribute("aria-expanded", "true");
      opts.comboboxEl.classList.add("is-dropdown-open");
      if (opts.searchInputEl) {
        opts.searchInputEl.value = "";
        if (opts.searchPlaceholder) opts.searchInputEl.placeholder = opts.searchPlaceholder;
      }
      render("");
      var selectedEl = opts.listEl ? opts.listEl.querySelector(".admin-combo-item.is-selected") : null;
      if (selectedEl && typeof selectedEl.scrollIntoView === "function") {
        selectedEl.scrollIntoView({ block: "nearest" });
      }
      if (opts.searchInputEl) {
        setTimeout(function () {
          opts.searchInputEl.focus();
        }, 0);
      }
    }

    function handleAddFromInput() {
      var raw = opts.searchInputEl ? opts.searchInputEl.value : "";
      var clean = normalizeCatalogLabel(raw);
      if (!clean) {
        if (opts.searchInputEl) {
          if (opts.addFocusPlaceholder) opts.searchInputEl.placeholder = opts.addFocusPlaceholder;
          opts.searchInputEl.focus();
        }
        return;
      }
      var existing = findCaseInsensitiveMatch(opts.getItems(), clean);
      if (existing) {
        selectValue(existing);
        return;
      }
      if (typeof opts.onAdd === "function") {
        var resolved = opts.onAdd(clean) || clean;
        selectValue(resolved);
      } else {
        selectValue(clean);
      }
    }

    opts.triggerEl.addEventListener("click", function () {
      if (isDisabled) return;
      if (opts.popoverEl.hidden) open();
      else close();
    });

    if (opts.searchInputEl) {
      opts.searchInputEl.addEventListener("input", function () {
        render(opts.searchInputEl.value);
      });

      opts.searchInputEl.addEventListener("keydown", function (e) {
        if (e.key === "Escape") {
          e.preventDefault();
          close();
          opts.triggerEl.focus();
          return;
        }
        if (e.key === "Enter") {
          e.preventDefault();
          var res = render(opts.searchInputEl.value);
          if (res.exactMatch) {
            selectValue(res.exactMatch);
          } else if (res.cleanQuery && res.filtered.length === 0) {
            handleAddFromInput();
          } else if (res.cleanQuery && res.filtered.length === 1) {
            selectValue(res.filtered[0]);
          }
        }
      });
    }

    if (opts.addBtnEl) {
      opts.addBtnEl.addEventListener("click", handleAddFromInput);
    }

    var api = {
      open: open,
      close: close,
      render: function () {
        render(opts.searchInputEl ? opts.searchInputEl.value : "");
      },
      isOpen: function () {
        return !opts.popoverEl.hidden;
      },
      setValue: function (val) {
        opts.hiddenInputEl.value = normalizeCatalogLabel(val);
        opts.triggerEl.classList.remove("is-invalid");
        syncTriggerDisplay();
      },
      setDisabled: function (disabled) {
        isDisabled = Boolean(disabled);
        if (isDisabled) {
          close();
          opts.hiddenInputEl.value = "";
          opts.triggerEl.classList.remove("is-invalid");
        }
        syncTriggerDisplay();
      },
      getValue: function () {
        return normalizeCatalogLabel(opts.hiddenInputEl.value);
      }
    };

    adminCombos.push(api);
    syncTriggerDisplay();
    return api;
  }

  function initVehicleComboboxes() {
    adminCombos = [];
    brandCombo = createAdminCombobox({
      comboboxEl: els.brandCombobox,
      triggerEl: els.brandTrigger,
      triggerTextEl: els.brandTriggerText,
      hiddenInputEl: els.carBrand,
      popoverEl: els.brandPopover,
      searchInputEl: els.brandSearch,
      listEl: els.brandList,
      addRowEl: els.brandAddRow,
      addBtnEl: els.brandAddBtn,
      placeholder: "Оберіть марку",
      searchPlaceholder: "Знайти марку...",
      addFocusPlaceholder: "Введіть назву нової марки...",
      emptyListText: "Марок не знайдено",
      entityLabelGenitive: "марку",
      entityLabelAccusative: "марку",
      getItems: getSortedBrands,
      onSelect: function (nextBrand, prevBrand) {
        if (!modelCombo) return;
        var changed = nextBrand.toLowerCase() !== String(prevBrand || "").toLowerCase();
        modelCombo.setDisabled(!nextBrand);
        if (changed) {
          modelCombo.setValue("");
        }
      },
      onAdd: function (newBrand) {
        var clean = normalizeCatalogLabel(newBrand);
        persistCustomVehicleEntry(clean, "")
          .then(function () {
            showToast("Марку «" + clean + "» додано до списку");
          })
          .catch(function (err) {
            showToast("Марку «" + clean + "» вибрано, але не вдалося зберегти в хмару: " + (err && err.message ? err.message : ""));
          });
        return clean;
      }
    });

    modelCombo = createAdminCombobox({
      comboboxEl: els.modelCombobox,
      triggerEl: els.modelTrigger,
      triggerTextEl: els.modelTriggerText,
      hiddenInputEl: els.carModel,
      popoverEl: els.modelPopover,
      searchInputEl: els.modelSearch,
      listEl: els.modelList,
      addRowEl: els.modelAddRow,
      addBtnEl: els.modelAddBtn,
      placeholder: "Оберіть модель",
      disabledPlaceholder: "Спочатку оберіть марку",
      searchPlaceholder: "Знайти модель...",
      addFocusPlaceholder: "Введіть назву нової моделі...",
      emptyListText: "Для цієї марки ще немає моделей — додайте першу нижче",
      entityLabelGenitive: "модель",
      entityLabelAccusative: "модель",
      getItems: function () {
        var currentBrand = brandCombo ? brandCombo.getValue() : els.carBrand.value;
        return getSortedModelsForBrand(currentBrand);
      },
      onAdd: function (newModel) {
        var currentBrand = brandCombo ? brandCombo.getValue() : els.carBrand.value;
        var cleanModel = normalizeCatalogLabel(newModel);
        var catalog = getMergedVehicleCatalog();
        var canonicalBrand = findCatalogBrandKey(catalog, currentBrand) || normalizeCatalogLabel(currentBrand);
        if (!canonicalBrand) return cleanModel;

        persistCustomVehicleEntry(canonicalBrand, cleanModel)
          .then(function () {
            showToast("Модель «" + canonicalBrand + " " + cleanModel + "» додано до списку");
          })
          .catch(function (err) {
            showToast("Модель «" + cleanModel + "» вибрано, але не вдалося зберегти в хмару: " + (err && err.message ? err.message : ""));
          });
        return cleanModel;
      }
    });

    bodyTypeCombo = createAdminCombobox({
      comboboxEl: els.bodyTypeCombobox,
      triggerEl: els.bodyTypeTrigger,
      triggerTextEl: els.bodyTypeTriggerText,
      hiddenInputEl: els.carBodyType,
      popoverEl: els.bodyTypePopover,
      searchInputEl: els.bodyTypeSearch,
      listEl: els.bodyTypeList,
      addRowEl: els.bodyTypeAddRow,
      addBtnEl: els.bodyTypeAddBtn,
      placeholder: "Оберіть або додайте кузов",
      searchPlaceholder: "Знайти або вписати кузов...",
      addFocusPlaceholder: "Введіть назву типу кузова...",
      emptyListText: "Типів кузова не знайдено",
      entityLabelGenitive: "кузов",
      entityLabelAccusative: "кузов",
      addEmptyBtnText: "+ Додати інший кузов...",
      getItems: getSortedBodyTypes,
      onAdd: function (newBody) {
        var clean = capitalizeFirstLetter(newBody);
        if (clean && !findCaseInsensitiveMatch(customBodyTypes, clean)) {
          customBodyTypes.push(clean);
        }
        return clean;
      }
    });
  }

  var DEFAULT_IMPORT_HINT = "Підтягує марку, модель, рік, пробіг, ціну, характеристики, опис та фото.";

  function setImportHint(text, mode) {
    if (!els.carImportHint) return;
    els.carImportHint.textContent = text || DEFAULT_IMPORT_HINT;
    els.carImportHint.classList.remove("is-error", "is-success");
    if (mode === "error") els.carImportHint.classList.add("is-error");
    else if (mode === "success") els.carImportHint.classList.add("is-success");
  }

  function applyImportedCarData(imported) {
    if (!imported || typeof imported !== "object") return;

    var catalog = getMergedVehicleCatalog();
    var rawBrand = normalizeCatalogLabel(imported.brand);
    var rawModel = normalizeCatalogLabel(imported.model);
    var matchedBrandKey = findCatalogBrandKey(catalog, rawBrand);
    var resolvedBrand = matchedBrandKey || rawBrand;

    var brandModels = matchedBrandKey ? getSortedModelsForBrand(matchedBrandKey) : [];
    var matchedModel = findCaseInsensitiveMatch(brandModels, rawModel);
    var resolvedModel = matchedModel || rawModel;

    var needCatalogSave =
      Boolean(resolvedBrand && !matchedBrandKey) ||
      Boolean(resolvedBrand && resolvedModel && !matchedModel);

    if (needCatalogSave) {
      persistCustomVehicleEntry(resolvedBrand, resolvedModel).catch(function () {});
    }

    if (brandCombo) {
      brandCombo.setValue(resolvedBrand);
    } else if (els.carBrand) {
      els.carBrand.value = resolvedBrand;
    }

    if (modelCombo) {
      modelCombo.setDisabled(!resolvedBrand);
      modelCombo.setValue(resolvedModel);
    } else if (els.carModel) {
      els.carModel.value = resolvedModel;
    }
    closeAllAdminCombos(null);

    if (els.carTitle) els.carTitle.value = "";
    if (imported.year && els.carYear) els.carYear.value = String(imported.year);
    if (imported.mileageThousandKm != null && els.carMileage) {
      els.carMileage.value = String(imported.mileageThousandKm);
    }
    if (imported.priceUsd != null && Number(imported.priceUsd) > 0 && els.carPrice) {
      els.carPrice.value = String(Math.round(Number(imported.priceUsd)));
    }
    if (els.carOldPrice && !els.carId.value) {
      els.carOldPrice.value = "";
    }
    updateDiscountPreview();

    if (imported.fuel && els.carFuel) els.carFuel.value = resolveFuelOption(imported.fuel);
    if (imported.vehicleType && els.carVehicleType) els.carVehicleType.value = imported.vehicleType;
    if (imported.engineLabel && els.carEngineLabel) els.carEngineLabel.value = imported.engineLabel;
    if (imported.transmission && els.carTransmission) els.carTransmission.value = imported.transmission;
    if (imported.drive && els.carDrive) els.carDrive.value = imported.drive;
    if (imported.bodyType) {
      var resolvedBody = resolveBodyTypeValue(imported.bodyType);
      if (bodyTypeCombo) bodyTypeCombo.setValue(resolvedBody);
      else if (els.carBodyType) els.carBodyType.value = resolvedBody;
    }
    if (imported.color && els.carColor) els.carColor.value = imported.color;
    if (imported.description && els.carDesc) els.carDesc.value = imported.description;

    var importedPhotos = Array.isArray(imported.images)
      ? imported.images.filter(function (u) { return Boolean(String(u || "").trim()); })
      : [];
    if (importedPhotos.length > 0) {
      var canReplacePhotos =
        state.photos.length === 0 ||
        window.confirm("Замінити поточні фото завантаженими з оголошення (" + importedPhotos.length + " шт.)?");
      if (canReplacePhotos) {
        state.photos = importedPhotos.slice();
        state.coverIndex = 0;
        renderPhotoPreviews();
      }
    }

    var label = [resolvedBrand, resolvedModel, imported.year || ""].filter(Boolean).join(" ");
    if (imported.source === "autoria") {
      var photoNote = importedPhotos.length > 0 ? " (фото: " + importedPhotos.length + ")" : "";
      setImportHint("Заповнено з AUTO.RIA: " + label + photoNote + ". Перевірте поля і натисніть «Зберегти».", "success");
      showToast("Дані з AUTO.RIA підтягнуто" + photoNote);
    } else {
      setImportHint("Розшифровано VIN (" + (imported.vin || "") + "): " + label + ". Додайте пробіг, ціну та фото.", "success");
      showToast("Характеристики за VIN підтягнуто");
    }
  }

  function triggerCarImport() {
    if (!store || typeof store.importCarFromSource !== "function") return;
    var raw = String(els.carImportInput ? els.carImportInput.value : "").trim();
    if (!raw) {
      setImportHint("Вставте посилання на auto.ria.com або 17-значний VIN-код.", "error");
      if (els.carImportInput) els.carImportInput.focus();
      return;
    }

    if (els.carImportBtn) {
      els.carImportBtn.disabled = true;
      els.carImportBtn.textContent = "Завантаження...";
    }
    setImportHint("Отримуємо дані автомобіля та завантажуємо фото...", "");

    store
      .importCarFromSource(raw, { uploadPhotos: true })
      .then(function (imported) {
        applyImportedCarData(imported);
      })
      .catch(function (err) {
        if (err && err.code === "AUTH_EXPIRED") {
          handleActionError("", err);
          return;
        }
        var msg = (err && err.message) || "Не вдалося підтягнути дані авто";
        setImportHint(msg, "error");
        showToast(msg);
      })
      .then(function () {
        if (els.carImportBtn) {
          els.carImportBtn.disabled = false;
          els.carImportBtn.textContent = "Підтягнути авто";
        }
      });
  }

  function resetCarForm() {
    els.carForm.reset();
    els.carId.value = "";
    if (els.carImportInput) els.carImportInput.value = "";
    setImportHint(DEFAULT_IMPORT_HINT, "");
    if (brandCombo) brandCombo.setValue("");
    else if (els.carBrand) els.carBrand.value = "";
    if (modelCombo) {
      modelCombo.setValue("");
      modelCombo.setDisabled(true);
    } else if (els.carModel) {
      els.carModel.value = "";
    }
    if (bodyTypeCombo) {
      bodyTypeCombo.setValue("");
    } else if (els.carBodyType) {
      els.carBodyType.value = "";
    }
    closeAllAdminCombos(null);
    var curYear = new Date().getFullYear();
    if (els.carYear) {
      els.carYear.max = String(Math.max(2027, curYear + 1));
      els.carYear.value = String(curYear - 5);
    }
    els.carMileage.value = "150";
    if (els.carOldPrice) els.carOldPrice.value = "";
    state.editingOriginalPriceUsd = null;
    state.editingOriginalOldPriceUsd = null;
    els.carFormTitle.textContent = "Додати нове авто";
    els.carFormCancel.hidden = true;
    state.photos = [];
    state.coverIndex = 0;
    renderPhotoPreviews();
    updateDiscountPreview();
    updateSubmitBtnState();
  }

  function loadCarIntoForm(car) {
    els.carId.value = car.id;
    if (brandCombo) {
      brandCombo.setValue(car.brand || "");
    } else {
      els.carBrand.value = car.brand;
    }
    if (modelCombo) {
      modelCombo.setDisabled(!normalizeCatalogLabel(car.brand));
      modelCombo.setValue(car.model || "");
    } else {
      els.carModel.value = car.model;
    }
    closeAllAdminCombos(null);
    els.carTitle.value = car.title;
    els.carYear.value = String(car.year);
    els.carMileage.value = String(car.mileageThousandKm);
    els.carPrice.value = String(car.priceUsd);
    state.editingOriginalPriceUsd = Number(car.priceUsd) || 0;
    state.editingOriginalOldPriceUsd =
      car.oldPriceUsd != null && Number(car.oldPriceUsd) > Number(car.priceUsd) && Number(car.priceUsd) > 0
        ? Number(car.oldPriceUsd)
        : null;
    if (els.carOldPrice) {
      els.carOldPrice.value =
        state.editingOriginalOldPriceUsd != null ? String(state.editingOriginalOldPriceUsd) : "";
    }
    els.carFuel.value = resolveFuelOption(car.fuel);
    var loadedStatus = String(car.status || "В наявності").trim();
    if (loadedStatus.toLowerCase() === "архів") loadedStatus = "Архів";
    else if (loadedStatus.toLowerCase() === "продано") loadedStatus = "Продано";
    els.carStatus.value = loadedStatus || "В наявності";
    if (!els.carStatus.value) els.carStatus.value = "В наявності";
    els.carEngineLabel.value = car.engineLabel;
    els.carVehicleType.value = car.vehicleType || "passenger";
    els.carTransmission.value = car.transmission;
    els.carDrive.value = car.drive;
    var loadedBody = resolveBodyTypeValue(car.bodyType);
    if (bodyTypeCombo) {
      bodyTypeCombo.setValue(loadedBody);
    } else {
      els.carBodyType.value = loadedBody;
    }
    els.carColor.value = car.color;
    els.carDesc.value = car.description;

    state.photos = Array.isArray(car.images) && car.images.length ? car.images.slice() : car.image ? [car.image] : [];
    var coverPos = state.photos.indexOf(car.image);
    state.coverIndex = coverPos >= 0 ? coverPos : 0;
    renderPhotoPreviews();

    els.carFormTitle.textContent = "Редагування: " + car.title;
    els.carFormCancel.hidden = false;
    updateDiscountPreview();
    updateSubmitBtnState();
    els.carForm.scrollIntoView({ behavior: "smooth" });
  }

  var FILTER_BODY_FALLBACK = {
    passenger: "Легковий",
    crossover: "Кросовер",
    suv: "Позашляховик",
    van: "Бус / Пікап",
    moto: "Мотоцикл"
  };

  var CANONICAL_ADMIN_STATUSES = ["В наявності", "В дорозі", "Бронь"];
  var ACTIVE_CARD_STATUS_OPTIONS = [
    { value: "В наявності", label: "В наявності" },
    { value: "В дорозі", label: "В дорозі" },
    { value: "Бронь", label: "Бронь" },
    { value: "Продано", label: "Продано (в архів)" }
  ];
  var ARCHIVE_CARD_STATUS_OPTIONS = [
    { value: "Архів", label: "В архіві" },
    { value: "Продано", label: "Продано" },
    { value: "В наявності", label: "↗ Відновити: В наявності" },
    { value: "В дорозі", label: "↗ Відновити: В дорозі" },
    { value: "Бронь", label: "↗ Відновити: Бронь" }
  ];

  function getAdminCarBodyLabel(car) {
    var body = normalizeCatalogLabel(car && car.bodyType);
    if (!body && car && car.vehicleType) {
      body = FILTER_BODY_FALLBACK[car.vehicleType] || "";
    }
    return capitalizeFirstLetter(body);
  }

  function getAdminCarStatusLabel(car) {
    return capitalizeFirstLetter(car && car.status);
  }

  function resetAdminSelectToAll(selectEl) {
    if (!selectEl) return;
    var opts = Array.prototype.slice.call(selectEl.options || []);
    var allOpt = opts.length > 0 ? opts[0] : null;
    selectEl.innerHTML = "";
    if (allOpt) {
      selectEl.appendChild(allOpt);
    } else {
      var opt = document.createElement("option");
      opt.value = "all";
      opt.textContent = "Усі";
      selectEl.appendChild(opt);
    }
    selectEl.value = "all";
  }

  function populateAdminSelectFromMap(selectEl, labelMap, keys, prevValue) {
    if (!selectEl) return "all";
    keys.forEach(function (key) {
      var opt = document.createElement("option");
      opt.value = key;
      opt.textContent = labelMap[key];
      selectEl.appendChild(opt);
    });
    var next = labelMap[prevValue] ? prevValue : "all";
    selectEl.value = next;
    return next;
  }

  function computeAdminCatalogBounds() {
    var list = getActiveAdminCars();
    var fallbackMaxYear = Math.max(2026, new Date().getFullYear() + 1);
    if (list.length === 0) {
      return { minYear: 2010, maxYear: fallbackMaxYear, minPrice: 0, maxPrice: 50000 };
    }
    var minY = Infinity;
    var maxY = -Infinity;
    var minP = Infinity;
    var maxP = -Infinity;

    list.forEach(function (car) {
      var y = Number(car.year) || new Date().getFullYear();
      var p = Number(car.priceUsd) || 0;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (p < minP) minP = p;
      if (p > maxP) maxP = p;
    });

    minP = Math.floor(minP / 100) * 100;
    maxP = Math.ceil(maxP / 100) * 100;
    return { minYear: minY, maxYear: maxY, minPrice: minP, maxPrice: maxP };
  }

  function updateAdminSingleDualRange(minInput, maxInput, fillEl, fromNumEl, toNumEl, minVal, maxVal, minBound, maxBound) {
    var minOnTop =
      maxBound > minBound &&
      (minVal >= maxBound || (minVal === maxVal && minVal - minBound > (maxBound - minBound) * 0.5));
    if (minInput) {
      minInput.value = String(minVal);
      minInput.style.zIndex = minOnTop ? "4" : "2";
    }
    if (maxInput) {
      maxInput.value = String(maxVal);
      maxInput.style.zIndex = minOnTop ? "3" : "4";
    }
    if (fillEl) {
      var span = maxBound - minBound;
      var leftPct = span > 0 ? ((minVal - minBound) / span) * 100 : 0;
      var rightPct = span > 0 ? ((maxVal - minBound) / span) * 100 : 100;
      leftPct = Math.max(0, Math.min(100, leftPct));
      rightPct = Math.max(leftPct, Math.min(100, rightPct));
      fillEl.style.left = leftPct + "%";
      fillEl.style.width = (rightPct - leftPct) + "%";
    }
    if (fromNumEl && document.activeElement !== fromNumEl) {
      fromNumEl.value = String(minVal);
    }
    if (toNumEl && document.activeElement !== toNumEl) {
      toNumEl.value = String(maxVal);
    }
  }

  function updateAdminDualRangeUI() {
    var b = state.listBounds;
    var f = state.listFilters;
    updateAdminSingleDualRange(
      els.filterYearMin,
      els.filterYearMax,
      els.filterYearFill,
      els.filterYearFrom,
      els.filterYearTo,
      f.yearMin,
      f.yearMax,
      b.minYear,
      b.maxYear
    );
    updateAdminSingleDualRange(
      els.filterPriceMin,
      els.filterPriceMax,
      els.filterPriceFill,
      els.filterPriceFrom,
      els.filterPriceTo,
      f.priceMin,
      f.priceMax,
      b.minPrice,
      b.maxPrice
    );
  }

  function syncAdminFilterBounds() {
    var b = computeAdminCatalogBounds();
    state.listBounds = b;

    if (els.filterYearMin && els.filterYearMax) {
      els.filterYearMin.min = String(b.minYear);
      els.filterYearMin.max = String(b.maxYear);
      els.filterYearMin.step = "1";
      els.filterYearMax.min = String(b.minYear);
      els.filterYearMax.max = String(b.maxYear);
      els.filterYearMax.step = "1";
      var sameYear = b.minYear >= b.maxYear;
      els.filterYearMin.disabled = sameYear;
      els.filterYearMax.disabled = sameYear;
      [els.filterYearFrom, els.filterYearTo].forEach(function (inp) {
        if (!inp) return;
        inp.min = String(b.minYear);
        inp.max = String(b.maxYear);
        inp.disabled = sameYear;
      });
    }

    if (els.filterPriceMin && els.filterPriceMax) {
      els.filterPriceMin.min = String(b.minPrice);
      els.filterPriceMin.max = String(b.maxPrice);
      els.filterPriceMin.step = "1";
      els.filterPriceMax.min = String(b.minPrice);
      els.filterPriceMax.max = String(b.maxPrice);
      els.filterPriceMax.step = "1";
      var samePrice = b.minPrice >= b.maxPrice;
      els.filterPriceMin.disabled = samePrice;
      els.filterPriceMax.disabled = samePrice;
      [els.filterPriceFrom, els.filterPriceTo].forEach(function (inp) {
        if (!inp) return;
        inp.min = String(b.minPrice);
        inp.max = String(b.maxPrice);
        inp.disabled = samePrice;
      });
    }

    if (!state.listFilters.yearTouched) {
      state.listFilters.yearMin = b.minYear;
      state.listFilters.yearMax = b.maxYear;
    } else {
      state.listFilters.yearMin = Math.max(b.minYear, Math.min(b.maxYear, state.listFilters.yearMin));
      state.listFilters.yearMax = Math.max(state.listFilters.yearMin, Math.min(b.maxYear, state.listFilters.yearMax));
    }

    if (!state.listFilters.priceTouched) {
      state.listFilters.priceMin = b.minPrice;
      state.listFilters.priceMax = b.maxPrice;
    } else {
      state.listFilters.priceMin = Math.max(b.minPrice, Math.min(b.maxPrice, state.listFilters.priceMin));
      state.listFilters.priceMax = Math.max(state.listFilters.priceMin, Math.min(b.maxPrice, state.listFilters.priceMax));
    }

    updateAdminDualRangeUI();
  }

  function initAdminFilterOptions() {
    var prevBrand = String(els.filterBrand ? els.filterBrand.value || "all" : "all").toLowerCase();
    var prevBody = String(els.filterBody ? els.filterBody.value || "all" : "all").toLowerCase();
    var prevFuel = String(els.filterFuel ? els.filterFuel.value || "all" : "all").toLowerCase();
    var prevStatus = String(els.filterStatus ? els.filterStatus.value || "all" : "all").toLowerCase();

    resetAdminSelectToAll(els.filterBrand);
    resetAdminSelectToAll(els.filterBody);
    resetAdminSelectToAll(els.filterFuel);
    resetAdminSelectToAll(els.filterStatus);

    var brandMap = {};
    var bodyMap = {};
    var fuelMap = {};
    var statusMap = {};

    CANONICAL_ADMIN_STATUSES.forEach(function (st) {
      statusMap[st.toLowerCase()] = st;
    });

    getActiveAdminCars().forEach(function (car) {
      var rawBrand = normalizeCatalogLabel(car && car.brand);
      var brandKey = rawBrand.toLowerCase();
      if (brandKey && !brandMap[brandKey]) brandMap[brandKey] = rawBrand;

      var bodyLabel = getAdminCarBodyLabel(car);
      var bodyKey = bodyLabel.toLowerCase();
      if (bodyKey && !bodyMap[bodyKey]) bodyMap[bodyKey] = bodyLabel;

      var rawFuel = capitalizeFirstLetter(car && car.fuel);
      var fuelKey = rawFuel.toLowerCase();
      if (fuelKey && !fuelMap[fuelKey]) fuelMap[fuelKey] = rawFuel;

      var statusLabel = getAdminCarStatusLabel(car);
      var statusKey = statusLabel.toLowerCase();
      if (statusKey && !statusMap[statusKey]) statusMap[statusKey] = statusLabel;
    });

    var sortUk = function (map) {
      return Object.keys(map).sort(function (a, b) {
        return map[a].localeCompare(map[b], "uk");
      });
    };

    var canonicalStatusKeys = CANONICAL_ADMIN_STATUSES.map(function (st) {
      return st.toLowerCase();
    });
    var extraStatusKeys = Object.keys(statusMap)
      .filter(function (k) {
        return canonicalStatusKeys.indexOf(k) === -1;
      })
      .sort(function (a, b) {
        return statusMap[a].localeCompare(statusMap[b], "uk");
      });

    state.listFilters.brand = populateAdminSelectFromMap(els.filterBrand, brandMap, sortUk(brandMap), prevBrand);
    state.listFilters.body = populateAdminSelectFromMap(els.filterBody, bodyMap, sortUk(bodyMap), prevBody);
    state.listFilters.fuel = populateAdminSelectFromMap(els.filterFuel, fuelMap, sortUk(fuelMap), prevFuel);
    state.listFilters.status = populateAdminSelectFromMap(
      els.filterStatus,
      statusMap,
      canonicalStatusKeys.concat(extraStatusKeys),
      prevStatus
    );

    syncAdminFilterBounds();
  }

  function createFilterArrowSvg() {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "la-combo-trigger__arrow");
    svg.setAttribute("width", "12");
    svg.setAttribute("height", "12");
    svg.setAttribute("viewBox", "0 0 12 12");
    svg.setAttribute("fill", "none");
    svg.setAttribute("aria-hidden", "true");
    var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", "M8.5 2L3.5 6L8.5 10V2Z");
    path.setAttribute("fill", "#FB6720");
    svg.appendChild(path);
    return svg;
  }

  function renderAdminFilterSelectOptions(cs) {
    var currentVal = cs.select.value;
    var opts = Array.prototype.slice.call(cs.select.options || cs.select.children || []);
    cs.list.innerHTML = "";

    opts.forEach(function (opt) {
      var isSelected = opt.value === currentVal;
      var li = document.createElement("li");
      li.className = "la-combo-item" + (isSelected ? " is-selected" : "");
      li.tabIndex = -1;
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", String(isSelected));

      var nameEl = document.createElement("span");
      nameEl.className = "la-combo-item__name";
      nameEl.textContent = opt.textContent;
      li.appendChild(nameEl);

      if (isSelected) {
        var check = document.createElement("span");
        check.className = "la-combo-item__check";
        check.textContent = "✓";
        li.appendChild(check);
      }

      li.addEventListener("click", function (e) {
        e.stopPropagation();
        cs.select.value = opt.value;
        cs.popover.hidden = true;
        cs.trigger.setAttribute("aria-expanded", "false");
        if (cs.container) cs.container.classList.remove("is-dropdown-open");
        syncAdminFilterSelect(cs);
        cs.select.dispatchEvent(new Event("change", { bubbles: true }));
      });

      cs.list.appendChild(li);
    });
  }

  function syncAdminFilterSelect(cs) {
    var opts = Array.prototype.slice.call(cs.select.options || cs.select.children || []);
    var current = opts[0] || null;
    for (var i = 0; i < opts.length; i++) {
      if (opts[i].value === cs.select.value) {
        current = opts[i];
        break;
      }
    }
    var currentLabel = current ? String(current.textContent || "").trim() : "";
    cs.triggerText.textContent = currentLabel;
    if (cs.labelText) {
      cs.trigger.setAttribute("aria-label", cs.labelText + (currentLabel ? ": " + currentLabel : ""));
    }
    renderAdminFilterSelectOptions(cs);
  }

  function syncAllAdminFilterSelects() {
    adminFilterSelects.forEach(syncAdminFilterSelect);
  }

  function enhanceAdminFilterSelect(selectEl) {
    if (!selectEl || selectEl._adminFilterEnhanced || !selectEl.parentNode) return;
    if (typeof document.createElementNS !== "function") return;

    var container = selectEl.closest(".filter-slot") || selectEl.parentNode;
    var labelEl =
      container && typeof container.querySelector === "function"
        ? container.querySelector(".filter-slot__label")
        : null;
    var labelText = labelEl ? String(labelEl.textContent || "").trim() : "";
    var listId = (selectEl.id || "admin-combo-" + (adminFilterSelects.length + 1)) + "-listbox";

    selectEl._adminFilterEnhanced = true;
    selectEl.classList.add("la-native-select-hidden");
    selectEl.tabIndex = -1;
    selectEl.setAttribute("aria-hidden", "true");

    var trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "la-combo-trigger la-combo-trigger--filter";
    trigger.setAttribute("aria-haspopup", "listbox");
    trigger.setAttribute("aria-expanded", "false");
    trigger.setAttribute("aria-controls", listId);

    var triggerText = document.createElement("span");
    triggerText.className = "la-combo-trigger__text";
    trigger.appendChild(triggerText);
    trigger.appendChild(createFilterArrowSvg());

    selectEl.parentNode.insertBefore(trigger, selectEl.nextSibling);

    var popover = document.createElement("div");
    popover.className = "la-combo-popover";
    popover.hidden = true;

    var list = document.createElement("ul");
    list.className = "la-combo-list";
    list.id = listId;
    list.setAttribute("role", "listbox");
    if (labelText) list.setAttribute("aria-label", labelText);
    popover.appendChild(list);

    container.appendChild(popover);

    var cs = {
      select: selectEl,
      container: container,
      trigger: trigger,
      triggerText: triggerText,
      popover: popover,
      list: list,
      labelText: labelText
    };
    adminFilterSelects.push(cs);

    function focusOptionAt(targetIndex) {
      var items = Array.prototype.slice.call(list.querySelectorAll(".la-combo-item"));
      if (items.length === 0) return;
      var clampedIdx = Math.max(0, Math.min(items.length - 1, targetIndex));
      items[clampedIdx].focus();
    }

    function openPopover(focusKeyboardOption) {
      closeAllAdminCombos(null);
      closeAllAdminFilterSelects(popover);
      popover.hidden = false;
      trigger.setAttribute("aria-expanded", "true");
      container.classList.add("is-dropdown-open");
      renderAdminFilterSelectOptions(cs);
      if (focusKeyboardOption) {
        var items = Array.prototype.slice.call(list.querySelectorAll(".la-combo-item"));
        var selectedIdx = 0;
        for (var i = 0; i < items.length; i++) {
          if (items[i].classList.contains("is-selected")) {
            selectedIdx = i;
            break;
          }
        }
        if (items[selectedIdx]) items[selectedIdx].focus();
      }
    }

    function closePopover(restoreFocus) {
      popover.hidden = true;
      trigger.setAttribute("aria-expanded", "false");
      container.classList.remove("is-dropdown-open");
      if (restoreFocus) trigger.focus();
    }

    trigger.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (popover.hidden) openPopover(false);
      else closePopover(false);
    });

    trigger.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        openPopover(true);
      }
    });

    popover.addEventListener("keydown", function (e) {
      var items = Array.prototype.slice.call(list.querySelectorAll(".la-combo-item"));
      var curIdx = items.indexOf(document.activeElement);
      if (e.key === "ArrowDown") {
        e.preventDefault();
        focusOptionAt(curIdx < 0 ? 0 : curIdx + 1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        focusOptionAt(curIdx <= 0 ? 0 : curIdx - 1);
      } else if ((e.key === "Enter" || e.key === " ") && curIdx >= 0) {
        e.preventDefault();
        items[curIdx].click();
        trigger.focus();
      } else if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        closePopover(true);
      }
    });

    if (container && container.tagName === "LABEL") {
      container.addEventListener("click", function (e) {
        if (popover.contains(e.target) || trigger.contains(e.target)) return;
        e.preventDefault();
        if (popover.hidden) openPopover();
        else closePopover();
      });
    }

    selectEl.addEventListener("change", function () {
      syncAdminFilterSelect(cs);
    });

    syncAdminFilterSelect(cs);
  }

  function initAdminFilterCustomSelects() {
    [
      els.filterBrand,
      els.filterBody,
      els.filterFuel,
      els.filterStatus,
      els.filterSort,
      els.archiveFilterBrand,
      els.archiveFilterReason,
      els.archiveFilterFuel,
      els.archiveFilterSort
    ].forEach(enhanceAdminFilterSelect);
  }

  function getFilteredAdminCars() {
    var q = String(els.carsSearch ? els.carsSearch.value || "" : "").trim().toLowerCase();
    var f = state.listFilters;
    var brandFilter = String(f.brand || "all").trim().toLowerCase();
    var bodyFilter = String(f.body || "all").trim().toLowerCase();
    var fuelFilter = String(f.fuel || "all").trim().toLowerCase();
    var statusFilter = String(f.status || "all").trim().toLowerCase();

    var list = getActiveAdminCars().filter(function (c) {
      if (q) {
        var hay = [c.title, c.brand, c.model, c.status, getAdminCarBodyLabel(c), c.fuel, String(c.year)]
          .join(" ")
          .toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      if (brandFilter !== "all" && String(c.brand || "").trim().toLowerCase() !== brandFilter) return false;
      if (bodyFilter !== "all" && getAdminCarBodyLabel(c).toLowerCase() !== bodyFilter) return false;
      if (fuelFilter !== "all" && String(c.fuel || "").trim().toLowerCase() !== fuelFilter) return false;
      if (statusFilter !== "all" && getAdminCarStatusLabel(c).toLowerCase() !== statusFilter) return false;
      if ((f.yearTouched || f.yearMin > state.listBounds.minYear) && Number(c.year) < f.yearMin) return false;
      if ((f.yearTouched || f.yearMax < state.listBounds.maxYear) && Number(c.year) > f.yearMax) return false;
      if ((f.priceTouched || f.priceMin > state.listBounds.minPrice) && Number(c.priceUsd) < f.priceMin) return false;
      if ((f.priceTouched || f.priceMax < state.listBounds.maxPrice) && Number(c.priceUsd) > f.priceMax) return false;
      return true;
    });

    if (f.sort === "price-asc") {
      list.sort(function (a, b) { return Number(a.priceUsd) - Number(b.priceUsd); });
    } else if (f.sort === "price-desc") {
      list.sort(function (a, b) { return Number(b.priceUsd) - Number(a.priceUsd); });
    } else if (f.sort === "year-desc") {
      list.sort(function (a, b) { return Number(b.year) - Number(a.year); });
    } else if (f.sort === "mileage-asc") {
      list.sort(function (a, b) { return Number(a.mileageThousandKm) - Number(b.mileageThousandKm); });
    }

    return list;
  }

  function updateAdminFilterHighlight(filteredCount) {
    var b = state.listBounds;
    var f = state.listFilters;
    var yearActive = f.yearMin > b.minYear || f.yearMax < b.maxYear;
    var priceActive = f.priceMin > b.minPrice || f.priceMax < b.maxPrice;
    var searchActive = Boolean(String(els.carsSearch ? els.carsSearch.value || "" : "").trim());

    var controls = [
      { slot: els.filterBrand ? els.filterBrand.closest(".filter-slot") : null, active: f.brand !== "all" },
      { slot: els.filterBody ? els.filterBody.closest(".filter-slot") : null, active: f.body !== "all" },
      { slot: els.filterFuel ? els.filterFuel.closest(".filter-slot") : null, active: f.fuel !== "all" },
      { slot: els.filterStatus ? els.filterStatus.closest(".filter-slot") : null, active: f.status !== "all" },
      { slot: els.filterYearSlot, active: yearActive },
      { slot: els.filterPriceSlot, active: priceActive },
      { slot: els.filterSort ? els.filterSort.closest(".filter-slot") : null, active: f.sort !== "default" }
    ];

    var anyActive = searchActive;
    controls.forEach(function (item) {
      if (item.slot) item.slot.classList.toggle("is-filtered", item.active);
      if (item.active) anyActive = true;
    });

    if (els.resetFiltersBtn) {
      els.resetFiltersBtn.hidden = !anyActive;
    }
    if (els.carsCount) {
      var totalActive = getActiveAdminCars().length;
      els.carsCount.textContent =
        "Показано " + filteredCount + " із " + totalActive + " авто на майданчику";
    }
  }

  function resetAdminFilters() {
    state.listFilters = {
      brand: "all",
      body: "all",
      fuel: "all",
      status: "all",
      yearMin: state.listBounds.minYear,
      yearMax: state.listBounds.maxYear,
      priceMin: state.listBounds.minPrice,
      priceMax: state.listBounds.maxPrice,
      yearTouched: false,
      priceTouched: false,
      sort: "default"
    };
    if (els.carsSearch) els.carsSearch.value = "";
    if (els.filterBrand) els.filterBrand.value = "all";
    if (els.filterBody) els.filterBody.value = "all";
    if (els.filterFuel) els.filterFuel.value = "all";
    if (els.filterStatus) els.filterStatus.value = "all";
    if (els.filterSort) els.filterSort.value = "default";
    updateAdminDualRangeUI();
    syncAllAdminFilterSelects();
    renderCarsList();
  }

  function buildAdminCarStatsRow(car) {
    if (!state.carViewsSupported) return null;
    var carStat = (state.carViewsMap && state.carViewsMap[car.id]) || null;
    var viewsNum = carStat ? Number(carStat.views) || 0 : 0;
    var visitorsNum = carStat ? Number(carStat.visitors) || 0 : 0;
    var contactsNum = carStat ? Number(carStat.contacts) || 0 : 0;

    var statsRow = document.createElement("div");
    statsRow.className = "admin-car-item__stats";

    var viewsBadge = document.createElement("span");
    viewsBadge.className = "admin-car-item__stat" + (viewsNum > 0 ? " has-views" : "");

    var eyeSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    eyeSvg.setAttribute("width", "13");
    eyeSvg.setAttribute("height", "13");
    eyeSvg.setAttribute("viewBox", "0 0 24 24");
    eyeSvg.setAttribute("fill", "none");
    eyeSvg.setAttribute("stroke", "currentColor");
    eyeSvg.setAttribute("stroke-width", "2.2");
    eyeSvg.setAttribute("stroke-linecap", "round");
    eyeSvg.setAttribute("stroke-linejoin", "round");
    eyeSvg.setAttribute("aria-hidden", "true");
    var eyePath = document.createElementNS("http://www.w3.org/2000/svg", "path");
    eyePath.setAttribute("d", "M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z");
    var eyeCircle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    eyeCircle.setAttribute("cx", "12");
    eyeCircle.setAttribute("cy", "12");
    eyeCircle.setAttribute("r", "3");
    eyeSvg.appendChild(eyePath);
    eyeSvg.appendChild(eyeCircle);
    viewsBadge.appendChild(eyeSvg);

    var viewsText = document.createElement("span");
    viewsText.textContent =
      "Переглядів: " +
      formatStatNumber(viewsNum) +
      (visitorsNum > 0 ? " (" + formatStatNumber(visitorsNum) + " люд.)" : "");
    viewsBadge.appendChild(viewsText);
    statsRow.appendChild(viewsBadge);

    if (contactsNum > 0) {
      var contactsBadge = document.createElement("span");
      contactsBadge.className = "admin-car-item__stat admin-car-item__stat--contacts";
      contactsBadge.textContent = "Звернень: " + formatStatNumber(contactsNum);
      statsRow.appendChild(contactsBadge);
    }

    return statsRow;
  }

  function formatArchiveDateLabel(isoStr) {
    if (!isoStr) return "";
    var dt = new Date(isoStr);
    if (isNaN(dt.getTime())) return "";
    var dd = String(dt.getDate());
    var mm = String(dt.getMonth() + 1);
    var yyyy = String(dt.getFullYear());
    if (dd.length < 2) dd = "0" + dd;
    if (mm.length < 2) mm = "0" + mm;
    return dd + "." + mm + "." + yyyy;
  }

  function renderCarsList() {
    var activeCars = getActiveAdminCars();
    els.tabCarsCount.textContent = String(activeCars.length);
    els.carsList.innerHTML = "";

    var filtered = getFilteredAdminCars();
    updateAdminFilterHighlight(filtered.length);

    if (filtered.length === 0) {
      var empty = document.createElement("p");
      empty.className = "panel-desc";
      empty.textContent =
        activeCars.length === 0
          ? "Активних авто на майданчику ще немає."
          : "За обраними параметрами авто не знайдено.";
      els.carsList.appendChild(empty);
      return;
    }

    filtered.forEach(function (car) {
      var item = document.createElement("div");
      item.className = "admin-car-item";

      var img = document.createElement("img");
      img.className = "admin-car-item__img";
      img.src = car.image;
      img.alt = car.title;
      img.onerror = function () {
        if (img._fallbackApplied) return;
        img._fallbackApplied = true;
        img.src = "assets/img/hero.jpg";
      };
      item.appendChild(img);

      var body = document.createElement("div");
      body.className = "admin-car-item__body";

      var title = document.createElement("h3");
      title.className = "admin-car-item__title";
      title.textContent = car.title;

      var mediaList = Array.isArray(car.images) ? car.images : [car.image];
      var videoCnt = mediaList.filter(isVideo).length;
      var photoCnt = mediaList.length - videoCnt;
      var meta = document.createElement("div");
      meta.className = "admin-car-item__meta";
      meta.textContent =
        car.year + " р. · " + car.mileageText + " · " + car.fuel +
        " · Фото: " + photoCnt + (videoCnt > 0 ? " · Відео: " + videoCnt : "");

      var price = document.createElement("div");
      price.className = "admin-car-item__price";
      if (car.oldPriceUsd != null && Number(car.oldPriceUsd) > Number(car.priceUsd) && Number(car.priceUsd) > 0) {
        var oldPriceSpan = document.createElement("span");
        oldPriceSpan.className = "admin-car-item__old-price";
        oldPriceSpan.textContent = formatAdminUsd(car.oldPriceUsd);
        price.appendChild(oldPriceSpan);
      }
      var curPriceSpan = document.createElement("span");
      curPriceSpan.textContent = formatAdminUsd(car.priceUsd);
      price.appendChild(curPriceSpan);

      body.appendChild(title);
      body.appendChild(meta);

      var statsRow = buildAdminCarStatsRow(car);
      if (statsRow) body.appendChild(statsRow);

      body.appendChild(price);
      item.appendChild(body);

      var controls = document.createElement("div");
      controls.className = "admin-car-item__controls";

      var statusSelect = document.createElement("select");
      statusSelect.className = "status-select";
      statusSelect.setAttribute("aria-label", "Статус авто " + car.title);
      var hasCurrentStatus = false;
      ACTIVE_CARD_STATUS_OPTIONS.forEach(function (optDef) {
        var opt = document.createElement("option");
        opt.value = optDef.value;
        opt.textContent = optDef.label;
        if (optDef.value === car.status) {
          opt.selected = true;
          hasCurrentStatus = true;
        }
        statusSelect.appendChild(opt);
      });
      if (!hasCurrentStatus && car.status) {
        var customOpt = document.createElement("option");
        customOpt.value = car.status;
        customOpt.textContent = car.status;
        customOpt.selected = true;
        statusSelect.insertBefore(customOpt, statusSelect.firstChild);
      }
      statusSelect.addEventListener("change", function () {
        var prevStatusVal = car.status || "В наявності";
        var nextStatusVal = statusSelect.value;
        if (state.cloudError) {
          statusSelect.value = prevStatusVal;
          showToast("Немає зв'язку з хмарою Supabase — спочатку відновіть з'єднання");
          return;
        }
        statusSelect.disabled = true;
        var updated = Object.assign({}, car, { status: nextStatusVal });
        store
          .upsertCar(updated, state.cars)
          .then(function () {
            if (isAdminStatusArchived(nextStatusVal) && els.carId.value === car.id) {
              resetCarForm();
            }
            return refreshState();
          })
          .then(function () {
            showToast(
              isAdminStatusArchived(nextStatusVal)
                ? "Статус «Продано» збережено — авто перенесено в архів"
                : "Статус оновлено"
            );
          })
          .catch(function (err) {
            statusSelect.value = prevStatusVal;
            statusSelect.disabled = false;
            handleActionError("Помилка: ", err);
          });
      });

      var btnRow = document.createElement("div");
      btnRow.className = "item-btn-row";

      var editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "btn btn--outline btn--sm";
      editBtn.textContent = "Редагувати";
      editBtn.addEventListener("click", function () {
        loadCarIntoForm(car);
      });

      var archiveBtn = document.createElement("button");
      archiveBtn.type = "button";
      archiveBtn.className = "btn btn--archive-outline btn--sm";
      archiveBtn.textContent = "В архів";
      archiveBtn.title = "Приховати з сайту та перенести в архів";
      archiveBtn.addEventListener("click", function () {
        if (state.cloudError) {
          showToast("Немає зв'язку з хмарою Supabase — спочатку відновіть з'єднання");
          return;
        }
        archiveBtn.disabled = true;
        statusSelect.disabled = true;
        var archivedCar = Object.assign({}, car, { status: "Архів" });
        store
          .upsertCar(archivedCar, state.cars)
          .then(function () {
            if (els.carId.value === car.id) resetCarForm();
            return refreshState();
          })
          .then(function () {
            showToast("Авто перенесено в архів");
          })
          .catch(function (err) {
            archiveBtn.disabled = false;
            statusSelect.disabled = false;
            handleActionError("Помилка: ", err);
          });
      });

      btnRow.appendChild(editBtn);
      btnRow.appendChild(archiveBtn);
      controls.appendChild(statusSelect);
      controls.appendChild(btnRow);
      item.appendChild(controls);
      els.carsList.appendChild(item);
    });
  }

  function initArchiveFilterOptions() {
    var prevBrand = String(els.archiveFilterBrand ? els.archiveFilterBrand.value || "all" : "all").toLowerCase();
    var prevFuel = String(els.archiveFilterFuel ? els.archiveFilterFuel.value || "all" : "all").toLowerCase();

    resetAdminSelectToAll(els.archiveFilterBrand);
    resetAdminSelectToAll(els.archiveFilterFuel);

    var brandMap = {};
    var fuelMap = {};

    getArchivedAdminCars().forEach(function (car) {
      var rawBrand = normalizeCatalogLabel(car && car.brand);
      var brandKey = rawBrand.toLowerCase();
      if (brandKey && !brandMap[brandKey]) brandMap[brandKey] = rawBrand;

      var rawFuel = capitalizeFirstLetter(car && car.fuel);
      var fuelKey = rawFuel.toLowerCase();
      if (fuelKey && !fuelMap[fuelKey]) fuelMap[fuelKey] = rawFuel;
    });

    var sortUk = function (map) {
      return Object.keys(map).sort(function (a, b) {
        return map[a].localeCompare(map[b], "uk");
      });
    };

    state.archiveFilters.brand = populateAdminSelectFromMap(els.archiveFilterBrand, brandMap, sortUk(brandMap), prevBrand);
    state.archiveFilters.fuel = populateAdminSelectFromMap(els.archiveFilterFuel, fuelMap, sortUk(fuelMap), prevFuel);
  }

  function getFilteredArchiveCars() {
    var q = String(els.archiveSearch ? els.archiveSearch.value || "" : "").trim().toLowerCase();
    var f = state.archiveFilters;
    var brandFilter = String(f.brand || "all").trim().toLowerCase();
    var reasonFilter = String(f.reason || "all").trim().toLowerCase();
    var fuelFilter = String(f.fuel || "all").trim().toLowerCase();

    var list = getArchivedAdminCars().filter(function (c) {
      var rawSt = String((c && c.status) || "").trim().toLowerCase();
      var reasonKey = rawSt === "продано" ? "продано" : "архів";
      if (q) {
        var hay = [c.title, c.brand, c.model, c.status, getAdminCarBodyLabel(c), c.fuel, String(c.year)]
          .join(" ")
          .toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      if (brandFilter !== "all" && String(c.brand || "").trim().toLowerCase() !== brandFilter) return false;
      if (reasonFilter !== "all" && reasonKey !== reasonFilter) return false;
      if (fuelFilter !== "all" && String(c.fuel || "").trim().toLowerCase() !== fuelFilter) return false;
      return true;
    });

    if (f.sort === "price-asc") {
      list.sort(function (a, b) { return Number(a.priceUsd) - Number(b.priceUsd); });
    } else if (f.sort === "price-desc") {
      list.sort(function (a, b) { return Number(b.priceUsd) - Number(a.priceUsd); });
    } else if (f.sort === "year-desc") {
      list.sort(function (a, b) { return Number(b.year) - Number(a.year); });
    } else if (f.sort === "mileage-asc") {
      list.sort(function (a, b) { return Number(a.mileageThousandKm) - Number(b.mileageThousandKm); });
    } else {
      list.sort(function (a, b) {
        var ta = a && a.archivedAt ? Date.parse(a.archivedAt) : NaN;
        var tb = b && b.archivedAt ? Date.parse(b.archivedAt) : NaN;
        if (isNaN(ta)) ta = a && a.createdAt ? Date.parse(a.createdAt) : 0;
        if (isNaN(tb)) tb = b && b.createdAt ? Date.parse(b.createdAt) : 0;
        return (tb || 0) - (ta || 0);
      });
    }

    return list;
  }

  function updateArchiveFilterHighlight(filteredCount) {
    var f = state.archiveFilters;
    var searchActive = Boolean(String(els.archiveSearch ? els.archiveSearch.value || "" : "").trim());
    var controls = [
      { slot: els.archiveFilterBrand ? els.archiveFilterBrand.closest(".filter-slot") : null, active: f.brand !== "all" },
      { slot: els.archiveFilterReason ? els.archiveFilterReason.closest(".filter-slot") : null, active: f.reason !== "all" },
      { slot: els.archiveFilterFuel ? els.archiveFilterFuel.closest(".filter-slot") : null, active: f.fuel !== "all" },
      { slot: els.archiveFilterSort ? els.archiveFilterSort.closest(".filter-slot") : null, active: f.sort !== "default" }
    ];

    var anyActive = searchActive;
    controls.forEach(function (item) {
      if (item.slot) item.slot.classList.toggle("is-filtered", item.active);
      if (item.active) anyActive = true;
    });

    if (els.archiveResetFiltersBtn) {
      els.archiveResetFiltersBtn.hidden = !anyActive;
    }
    if (els.archiveCount) {
      var totalArchived = getArchivedAdminCars().length;
      els.archiveCount.textContent =
        "Показано " + filteredCount + " із " + totalArchived + " авто в архіві";
    }
  }

  function resetArchiveFilters() {
    state.archiveFilters = {
      brand: "all",
      reason: "all",
      fuel: "all",
      sort: "default"
    };
    if (els.archiveSearch) els.archiveSearch.value = "";
    if (els.archiveFilterBrand) els.archiveFilterBrand.value = "all";
    if (els.archiveFilterReason) els.archiveFilterReason.value = "all";
    if (els.archiveFilterFuel) els.archiveFilterFuel.value = "all";
    if (els.archiveFilterSort) els.archiveFilterSort.value = "default";
    syncAllAdminFilterSelects();
    renderArchiveList();
  }

  function renderArchiveList() {
    var archivedCars = getArchivedAdminCars();
    if (els.tabArchiveCount) {
      els.tabArchiveCount.textContent = String(archivedCars.length);
    }
    if (!els.archiveList) return;
    els.archiveList.innerHTML = "";

    var filtered = getFilteredArchiveCars();
    updateArchiveFilterHighlight(filtered.length);

    if (filtered.length === 0) {
      var empty = document.createElement("p");
      empty.className = "panel-desc";
      empty.textContent =
        archivedCars.length === 0
          ? "Архів порожній. Перенесені в архів або продані авто з'являться тут."
          : "За обраними фільтрами в архіві авто не знайдено.";
      els.archiveList.appendChild(empty);
      return;
    }

    filtered.forEach(function (car) {
      var isSold = String(car.status || "").trim().toLowerCase() === "продано";
      var currentArchiveVal = isSold ? "Продано" : "Архів";

      var item = document.createElement("div");
      item.className = "admin-car-item admin-car-item--archived";

      var img = document.createElement("img");
      img.className = "admin-car-item__img";
      img.src = car.image;
      img.alt = car.title;
      img.onerror = function () {
        if (img._fallbackApplied) return;
        img._fallbackApplied = true;
        img.src = "assets/img/hero.jpg";
      };
      item.appendChild(img);

      var body = document.createElement("div");
      body.className = "admin-car-item__body";

      var badgesRow = document.createElement("div");
      badgesRow.className = "admin-archive-badges";

      var reasonBadge = document.createElement("span");
      reasonBadge.className =
        "admin-archive-badge " + (isSold ? "admin-archive-badge--sold" : "admin-archive-badge--archived");
      reasonBadge.textContent = isSold ? "Продано" : "В архіві";
      badgesRow.appendChild(reasonBadge);

      var archiveDateText = formatArchiveDateLabel(car.archivedAt);
      if (archiveDateText) {
        var dateSpan = document.createElement("span");
        dateSpan.className = "admin-archive-date";
        dateSpan.textContent = "з " + archiveDateText;
        badgesRow.appendChild(dateSpan);
      }

      var title = document.createElement("h3");
      title.className = "admin-car-item__title";
      title.textContent = car.title;

      var mediaList = Array.isArray(car.images) ? car.images : [car.image];
      var videoCnt = mediaList.filter(isVideo).length;
      var photoCnt = mediaList.length - videoCnt;
      var meta = document.createElement("div");
      meta.className = "admin-car-item__meta";
      meta.textContent =
        car.year + " р. · " + car.mileageText + " · " + car.fuel +
        " · Фото: " + photoCnt + (videoCnt > 0 ? " · Відео: " + videoCnt : "");

      var price = document.createElement("div");
      price.className = "admin-car-item__price";
      if (car.oldPriceUsd != null && Number(car.oldPriceUsd) > Number(car.priceUsd) && Number(car.priceUsd) > 0) {
        var oldPriceSpan = document.createElement("span");
        oldPriceSpan.className = "admin-car-item__old-price";
        oldPriceSpan.textContent = formatAdminUsd(car.oldPriceUsd);
        price.appendChild(oldPriceSpan);
      }
      var curPriceSpan = document.createElement("span");
      curPriceSpan.textContent = formatAdminUsd(car.priceUsd);
      price.appendChild(curPriceSpan);

      body.appendChild(badgesRow);
      body.appendChild(title);
      body.appendChild(meta);

      var statsRow = buildAdminCarStatsRow(car);
      if (statsRow) body.appendChild(statsRow);

      body.appendChild(price);
      item.appendChild(body);

      var controls = document.createElement("div");
      controls.className = "admin-car-item__controls";

      var statusSelect = document.createElement("select");
      statusSelect.className = "status-select";
      statusSelect.setAttribute("aria-label", "Статус або відновлення авто " + car.title);
      ARCHIVE_CARD_STATUS_OPTIONS.forEach(function (optDef) {
        var opt = document.createElement("option");
        opt.value = optDef.value;
        opt.textContent = optDef.label;
        if (optDef.value === currentArchiveVal) opt.selected = true;
        statusSelect.appendChild(opt);
      });
      statusSelect.addEventListener("change", function () {
        var nextVal = statusSelect.value;
        if (state.cloudError) {
          statusSelect.value = currentArchiveVal;
          showToast("Немає зв'язку з хмарою Supabase — спочатку відновіть з'єднання");
          return;
        }
        statusSelect.disabled = true;
        var updated = Object.assign({}, car, { status: nextVal });
        store
          .upsertCar(updated, state.cars)
          .then(function () {
            return refreshState();
          })
          .then(function () {
            showToast(
              isAdminStatusArchived(nextVal)
                ? "Статус в архіві оновлено"
                : "Авто відновлено на вітрину («" + nextVal + "»)"
            );
          })
          .catch(function (err) {
            statusSelect.value = currentArchiveVal;
            statusSelect.disabled = false;
            handleActionError("Помилка: ", err);
          });
      });

      var btnRow = document.createElement("div");
      btnRow.className = "item-btn-row";

      var restoreBtn = document.createElement("button");
      restoreBtn.type = "button";
      restoreBtn.className = "btn btn--restore btn--sm";
      restoreBtn.textContent = "Відновити";
      restoreBtn.title = "Повернути авто на вітрину «Авто в наявності»";
      restoreBtn.addEventListener("click", function () {
        if (state.cloudError) {
          showToast("Немає зв'язку з хмарою Supabase — спочатку відновіть з'єднання");
          return;
        }
        restoreBtn.disabled = true;
        statusSelect.disabled = true;
        var restored = Object.assign({}, car, { status: "В наявності" });
        store
          .upsertCar(restored, state.cars)
          .then(function () {
            return refreshState();
          })
          .then(function () {
            showToast("Авто відновлено у «В наявності»");
          })
          .catch(function (err) {
            restoreBtn.disabled = false;
            statusSelect.disabled = false;
            handleActionError("Помилка: ", err);
          });
      });

      var editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "btn btn--outline btn--sm";
      editBtn.textContent = "Редагувати";
      editBtn.addEventListener("click", function () {
        activateAdminTab("cars");
        loadCarIntoForm(car);
      });

      var delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn btn--danger-outline btn--sm";
      delBtn.textContent = "Видалити";
      delBtn.title = "Видалити з бази та Storage назавжди";
      delBtn.addEventListener("click", function () {
        if (state.cloudError) {
          showToast("Немає зв'язку з хмарою Supabase — спочатку відновіть з'єднання");
          return;
        }
        if (
          !window.confirm(
            "Видалити «" +
              car.title +
              "» з архіву НАЗАВЖДИ разом із усіма фото? Цю дію неможливо скасувати."
          )
        ) {
          return;
        }
        delBtn.disabled = true;
        store
          .deleteCar(car.id, state.cars)
          .then(function () {
            if (els.carId.value === car.id) resetCarForm();
            return refreshState();
          })
          .then(function () {
            showToast("Авто остаточно видалено з архіву");
          })
          .catch(function (err) {
            delBtn.disabled = false;
            handleActionError("Помилка: ", err);
          });
      });

      btnRow.appendChild(restoreBtn);
      btnRow.appendChild(editBtn);
      btnRow.appendChild(delBtn);
      controls.appendChild(statusSelect);
      controls.appendChild(btnRow);
      item.appendChild(controls);
      els.archiveList.appendChild(item);
    });
  }

  function populateSettingsForm() {
    var cfg = state.config || {};
    els.setPhoneDisplay.value = cfg.phoneDisplay || "";
    els.setPhoneHref.value = cfg.phoneHref || "";
    if (els.setPhone2Display) els.setPhone2Display.value = cfg.phone2Display || "";
    if (els.setPhone2Href) els.setPhone2Href.value = cfg.phone2Href || "";
    els.setTelegramUrl.value = cfg.telegramUrl || "";
    els.setWorkHours.value = cfg.workHours || "";
    els.setCity.value = cfg.city || "";
    els.setRateUsd.value = cfg.rates && cfg.rates.usdToUah ? String(cfg.rates.usdToUah) : "44.93";
    els.setRateEur.value = cfg.rates && cfg.rates.eurToUsd ? String(cfg.rates.eurToUsd) : "1.11044";
    if (els.setRatesAutoSync) {
      els.setRatesAutoSync.checked = cfg.ratesAutoSync !== false;
    }
    if (els.ratesSyncStatus) {
      if (cfg.ratesAutoSync === false) {
        els.ratesSyncStatus.textContent = "Автооновлення вимкнено (ручний режим)";
      } else if (cfg.ratesExchangeDate) {
        els.ratesSyncStatus.textContent =
          "Джерело: " + (cfg.ratesSource || "НБУ") + " (за " + cfg.ratesExchangeDate + ") · Автооновлення увімкнено";
      } else {
        els.ratesSyncStatus.textContent = "Джерело: НБУ · Автооновлення увімкнено";
      }
    }
    els.setLocalPassword.value = "";
    setPasswordVisibility(els.setLocalPassword, false);
  }

  function refreshCarViewCounts() {
    if (!store.loadCarViewCounts) return Promise.resolve();
    return store
      .loadCarViewCounts()
      .then(function (res) {
        state.carViewsSupported = Boolean(res && res.supported);
        state.carViewsMap = (res && res.counts) || {};
        state.carViewsLoaded = true;
        if (els.adminViewsSqlBanner) {
          els.adminViewsSqlBanner.hidden = !(res && res.needsSqlUpdate);
        }
        renderCarsList();
        renderArchiveList();
      })
      .catch(function (err) {
        if (err && err.code === "AUTH_EXPIRED") {
          handleActionError("", err);
        }
      });
  }

  function refreshState() {
    return store.loadPublicState({ includeArchived: true, useAuth: true }).then(function (data) {
      state.config = data.config;
      state.cars = data.cars;
      state.cloudError = Boolean(data.cloudError);
      if (els.cloudErrorBanner) {
        els.cloudErrorBanner.hidden = !state.cloudError;
      }
      initAdminFilterOptions();
      initArchiveFilterOptions();
      syncAllAdminFilterSelects();
      renderCarsList();
      renderArchiveList();
      populateSettingsForm();
      refreshCarViewCounts();
      adminCombos.forEach(function (combo) {
        if (combo.isOpen()) combo.render();
      });
      var sb = store.getSupabaseConfig();
      if (sb.configured) {
        if (els.syncCloudBtn) {
          els.syncCloudBtn.hidden = Boolean(data.hasCloudRows || data.cloudError);
        }
        if (els.cloudStatusText) {
          if (data.cloudError) {
            els.cloudStatusText.textContent =
              "Тимчасово не вдалося з'єднатися з Supabase (" +
              sb.url +
              "). Перевірте інтернет та оновіть сторінку.";
          } else if (data.hasCloudRows) {
            var activeCount = getActiveAdminCars().length;
            var archivedCount = getArchivedAdminCars().length;
            els.cloudStatusText.textContent =
              "Підключено Supabase (" +
              sb.url +
              "). У хмарі активних авто: " +
              activeCount +
              (archivedCount > 0 ? " (в архіві: " + archivedCount + ")" : "") +
              ". Усі зміни зберігаються напряму в базі.";
          } else {
            els.cloudStatusText.textContent =
              "Supabase підключено (" +
              sb.url +
              "), але таблиця в хмарі ще порожня. Натисніть нижче «Перенести локальні авто в Supabase», щоб зберегти ваші авто і медіа в базу.";
          }
        }
      }
    });
  }

  var autoOrphanCleanupDone = false;

  var PAGE_LABELS = {
    lot: "Авто в наявності",
    transit: "Авто в дорозі",
    about: "Про нас",
    calculator: "Калькулятор"
  };

  var DEVICE_LABELS = {
    mobile: "Смартфони",
    desktop: "Комп'ютери",
    tablet: "Планшети"
  };

  function formatStatNumber(val) {
    return Number(val || 0).toLocaleString("uk-UA");
  }

  function formatChartDayLabel(isoDate) {
    var parts = String(isoDate || "").split("-");
    if (parts.length !== 3) return String(isoDate || "");
    return parts[2] + "." + parts[1];
  }

  function renderAnalyticsList(containerEl, rows, emptyText, getName, getCount, getValueText) {
    if (!containerEl) return;
    containerEl.innerHTML = "";
    if (!Array.isArray(rows) || rows.length === 0) {
      var empty = document.createElement("p");
      empty.className = "analytics-empty";
      empty.textContent = emptyText;
      containerEl.appendChild(empty);
      return;
    }

    var maxVal = 0;
    rows.forEach(function (item) {
      var c = Number(getCount(item)) || 0;
      if (c > maxVal) maxVal = c;
    });
    if (maxVal <= 0) maxVal = 1;

    rows.forEach(function (item) {
      var count = Number(getCount(item)) || 0;
      var pct = Math.max(4, Math.round((count / maxVal) * 100));

      var row = document.createElement("div");
      row.className = "analytics-row";

      var head = document.createElement("div");
      head.className = "analytics-row__head";

      var nameEl = document.createElement("span");
      nameEl.className = "analytics-row__name";
      nameEl.textContent = getName(item);
      nameEl.title = getName(item);

      var valEl = document.createElement("span");
      valEl.className = "analytics-row__val";
      valEl.textContent = getValueText(item);

      var bar = document.createElement("div");
      bar.className = "analytics-row__bar";

      var fill = document.createElement("div");
      fill.className = "analytics-row__fill";
      fill.style.width = pct + "%";

      bar.appendChild(fill);
      head.appendChild(nameEl);
      head.appendChild(valEl);
      row.appendChild(head);
      row.appendChild(bar);
      containerEl.appendChild(row);
    });
  }

  function renderAnalyticsDailyChart(dailyRows) {
    if (!els.analyticsDailyChart) return;
    els.analyticsDailyChart.innerHTML = "";
    if (!Array.isArray(dailyRows) || dailyRows.length === 0) {
      var empty = document.createElement("p");
      empty.className = "analytics-empty";
      empty.textContent = "Даних по днях поки немає.";
      els.analyticsDailyChart.appendChild(empty);
      return;
    }

    if (els.analyticsChartTitle) {
      els.analyticsChartTitle.textContent =
        "Динаміка відвідувань по днях (останні " + dailyRows.length + " дн.)";
    }

    var maxVisitors = 0;
    dailyRows.forEach(function (d) {
      var v = Number(d && d.visitors) || 0;
      if (v > maxVisitors) maxVisitors = v;
    });
    if (maxVisitors <= 0) maxVisitors = 1;

    dailyRows.forEach(function (d) {
      var visitors = Number(d && d.visitors) || 0;
      var sessions = Number(d && d.sessions) || 0;
      var carViews = Number(d && d.carViews) || 0;
      var pct = visitors > 0 ? Math.max(8, Math.round((visitors / maxVisitors) * 100)) : 3;

      var col = document.createElement("div");
      col.className = "analytics-bar-col";
      col.title =
        formatChartDayLabel(d.date) +
        " — унікальних: " +
        visitors +
        ", входів: " +
        sessions +
        ", переглядів авто: " +
        carViews;

      var num = document.createElement("span");
      num.className = "analytics-bar-num";
      num.textContent = visitors > 0 ? String(visitors) : "";

      var track = document.createElement("div");
      track.className = "analytics-bar-track";

      var fill = document.createElement("div");
      fill.className = "analytics-bar-fill" + (visitors === 0 ? " is-zero" : "");
      fill.style.height = pct + "%";

      var dateEl = document.createElement("span");
      dateEl.className = "analytics-bar-date";
      dateEl.textContent = formatChartDayLabel(d.date);

      track.appendChild(fill);
      col.appendChild(num);
      col.appendChild(track);
      col.appendChild(dateEl);
      els.analyticsDailyChart.appendChild(col);
    });
  }

  function renderSiteAnalytics(data) {
    if (!els.analyticsContent) return;
    if (els.analyticsSetupBox) els.analyticsSetupBox.hidden = true;
    els.analyticsContent.hidden = false;

    var summary = (data && data.summary) || {};
    var period = (data && data.period) || {};

    if (els.analyticsOverviewStrip) {
      els.analyticsOverviewStrip.innerHTML = "";
      var stripItems = [
        { label: "Сьогодні", data: summary.today || {} },
        { label: "Останні 7 днів", data: summary.days7 || {} },
        { label: "Останні 30 днів", data: summary.days30 || {} },
        { label: "Весь час", data: summary.allTime || {} }
      ];
      stripItems.forEach(function (item) {
        var box = document.createElement("div");
        box.className = "analytics-strip__item";

        var lbl = document.createElement("span");
        lbl.className = "analytics-strip__label";
        lbl.textContent = item.label;

        var val = document.createElement("strong");
        val.className = "analytics-strip__value";
        val.textContent = formatStatNumber(item.data.visitors) + " людей";

        var sub = document.createElement("span");
        sub.className = "analytics-strip__sub";
        sub.textContent =
          "Входів: " +
          formatStatNumber(item.data.sessions) +
          " · Авто: " +
          formatStatNumber(item.data.carViews);

        box.appendChild(lbl);
        box.appendChild(val);
        box.appendChild(sub);
        els.analyticsOverviewStrip.appendChild(box);
      });
    }

    if (els.analyticsKpiVisitors) {
      els.analyticsKpiVisitors.textContent = formatStatNumber(period.visitors);
    }
    if (els.analyticsKpiVisitorsMeta) {
      els.analyticsKpiVisitorsMeta.textContent =
        "Нових: " +
        formatStatNumber(period.newVisitors) +
        " · Повернулися: " +
        formatStatNumber(period.returningVisitors);
    }

    if (els.analyticsKpiSessions) {
      els.analyticsKpiSessions.textContent = formatStatNumber(period.sessions);
    }
    if (els.analyticsKpiSessionsMeta) {
      var visitorsNum = Number(period.visitors) || 0;
      var sessionsNum = Number(period.sessions) || 0;
      var avgVisits = visitorsNum > 0 ? (sessionsNum / visitorsNum).toFixed(1) : "0.0";
      els.analyticsKpiSessionsMeta.textContent = "У середньому входів на людину: " + avgVisits;
    }

    if (els.analyticsKpiViews) {
      var totalViews = (Number(period.pageViews) || 0) + (Number(period.carViews) || 0);
      els.analyticsKpiViews.textContent = formatStatNumber(totalViews);
    }
    if (els.analyticsKpiViewsMeta) {
      els.analyticsKpiViewsMeta.textContent =
        "Сторінки: " +
        formatStatNumber(period.pageViews) +
        " · Картки авто: " +
        formatStatNumber(period.carViews);
    }

    if (els.analyticsKpiContacts) {
      els.analyticsKpiContacts.textContent = formatStatNumber(period.contactClicks);
    }
    if (els.analyticsKpiContactsMeta) {
      var channels = Array.isArray(data && data.channels) ? data.channels : [];
      var phoneCount = 0;
      var tgCount = 0;
      channels.forEach(function (ch) {
        if (!ch) return;
        if (ch.channel === "telegram") tgCount += Number(ch.clicks) || 0;
        else phoneCount += Number(ch.clicks) || 0;
      });
      els.analyticsKpiContactsMeta.textContent =
        "Телефон: " + formatStatNumber(phoneCount) + " · Telegram: " + formatStatNumber(tgCount);
    }

    renderAnalyticsDailyChart(data && data.daily);

    renderAnalyticsList(
      els.analyticsTopCars,
      data && data.topCars,
      "Картки авто за обраний період ще не відкривали.",
      function (c) { return c.carTitle || c.carId; },
      function (c) { return c.views; },
      function (c) { return formatStatNumber(c.views) + " (" + formatStatNumber(c.visitors) + " люд.)"; }
    );

    renderAnalyticsList(
      els.analyticsPagesList,
      data && data.pages,
      "Переглядів сторінок за обраний період ще немає.",
      function (p) { return PAGE_LABELS[p.page] || p.page; },
      function (p) { return p.views; },
      function (p) { return formatStatNumber(p.views) + " (" + formatStatNumber(p.visitors) + " люд.)"; }
    );

    renderAnalyticsList(
      els.analyticsDevicesList,
      data && data.devices,
      "Немає даних про пристрої.",
      function (d) { return DEVICE_LABELS[d.device] || d.device; },
      function (d) { return d.visitors; },
      function (d) { return formatStatNumber(d.visitors) + " люд. (" + formatStatNumber(d.sessions) + " вход.)"; }
    );

    renderAnalyticsList(
      els.analyticsSourcesList,
      data && data.sources,
      "Немає даних про джерела переходів.",
      function (s) { return s.source || "Прямий перехід"; },
      function (s) { return s.sessions; },
      function (s) { return formatStatNumber(s.sessions) + " вход. (" + formatStatNumber(s.visitors) + " люд.)"; }
    );

    if (els.analyticsStatusText) {
      var daysLabel =
        Number(period.days) >= 3650
          ? "весь час"
          : Number(period.days) === 1
            ? "сьогодні"
            : "останні " + period.days + " дн.";
      els.analyticsStatusText.textContent =
        "Показано дані за " + daysLabel + " (київський час · оновлено щойно).";
    }
  }

  function showAnalyticsSetupState(message, allowSqlCopy) {
    if (els.analyticsContent) els.analyticsContent.hidden = true;
    if (els.analyticsSetupBox) els.analyticsSetupBox.hidden = false;
    if (els.analyticsSetupDesc && message) els.analyticsSetupDesc.textContent = message;
    if (els.analyticsCopySqlBtn) els.analyticsCopySqlBtn.hidden = !allowSqlCopy;
    if (els.analyticsStatusText) {
      els.analyticsStatusText.textContent = "Очікує одноразового налаштування в Supabase SQL Editor.";
    }
  }

  function fetchSiteAnalytics(showSuccessToast) {
    if (!store.loadSiteAnalytics) return Promise.resolve();
    var sb = store.getSupabaseConfig();
    if (!sb.configured) {
      showAnalyticsSetupState(
        "Статистика працює у хмарному режимі Supabase. Підключіть проєкт Supabase у js/data.js.",
        false
      );
      return Promise.resolve();
    }

    if (state.analyticsLoading) return Promise.resolve();
    state.analyticsLoading = true;
    if (els.analyticsRefreshBtn) {
      els.analyticsRefreshBtn.disabled = true;
      els.analyticsRefreshBtn.textContent = "Оновлення...";
    }

    return store
      .loadSiteAnalytics(state.analyticsDays)
      .then(function (res) {
        state.analyticsLoaded = true;
        state.analyticsData = res;
        renderSiteAnalytics(res);
        if (showSuccessToast) showToast("Статистику оновлено");
      })
      .catch(function (err) {
        if (err && err.code === "AUTH_EXPIRED") {
          handleActionError("", err);
          return;
        }
        if (err && err.code === "ANALYTICS_NOT_SETUP") {
          showAnalyticsSetupState(
            "Таблиця та функції статистики ще не створені у вашій базі Supabase. Виконайте короткий скрипт нижче — це потрібно зробити один раз.",
            true
          );
          return;
        }
        handleActionError("Помилка завантаження статистики: ", err);
      })
      .then(function () {
        state.analyticsLoading = false;
        if (els.analyticsRefreshBtn) {
          els.analyticsRefreshBtn.disabled = false;
          els.analyticsRefreshBtn.textContent = "Оновити";
        }
      });
  }

  function showDashboard() {
    els.loginView.hidden = true;
    els.dashboardView.hidden = false;
    els.logoutBtn.hidden = false;
    if (els.analyticsIgnoreSelf && store.isAnalyticsSelfIgnored) {
      els.analyticsIgnoreSelf.checked = store.isAnalyticsSelfIgnored();
    }
    refreshState()
      .then(function () {
        var sb = store.getSupabaseConfig();
        if (sb.configured && !state.cloudError && !autoOrphanCleanupDone && store.cleanupOrphanedStorageFiles) {
          autoOrphanCleanupDone = true;
          store
            .cleanupOrphanedStorageFiles({
              minAgeMs: 24 * 60 * 60 * 1000,
              excludeUrls: state.photos
            })
            .then(function (res) {
              if (res && res.deleted > 0) {
                showToast(
                  "Автоматично прибрано зайвих дублікатів у Storage: " +
                    res.deleted +
                    " (" +
                    formatBytesMb(res.freedBytes) +
                    ")"
                );
              }
            })
            .catch(function () {});
        }
      })
      .catch(function (err) {
        handleActionError("", err);
      });
  }

  function setPasswordVisibility(inputEl, visible) {
    if (!inputEl) return;
    var show = Boolean(visible);
    inputEl.type = show ? "text" : "password";
    var btn = document.querySelector('[data-password-toggle="' + inputEl.id + '"]');
    if (btn) {
      btn.classList.toggle("is-visible", show);
      btn.setAttribute("aria-pressed", String(show));
      var label = show ? "Приховати пароль" : "Показати пароль";
      btn.setAttribute("aria-label", label);
      btn.setAttribute("title", label);
    }
  }

  function showLogin() {
    els.loginView.hidden = false;
    els.dashboardView.hidden = true;
    els.logoutBtn.hidden = true;
    setPasswordVisibility(els.loginPassword, false);
    if (els.loginRemember && store.getRememberMe) {
      els.loginRemember.checked = store.getRememberMe();
    }
    if (els.loginEmail && !String(els.loginEmail.value || "").trim() && store.getRememberedEmail) {
      var savedEmail = store.getRememberedEmail();
      if (savedEmail) els.loginEmail.value = savedEmail;
    }
  }

  function bindEvents() {
    document.querySelectorAll("[data-password-toggle]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var targetId = btn.getAttribute("data-password-toggle");
        var inputEl = targetId ? document.getElementById(targetId) : null;
        if (!inputEl) return;
        setPasswordVisibility(inputEl, inputEl.type === "password");
      });
    });

    els.loginForm.addEventListener("submit", function (e) {
      e.preventDefault();
      els.loginError.hidden = true;
      if (els.loginSubmitBtn) {
        els.loginSubmitBtn.disabled = true;
        els.loginSubmitBtn.textContent = "Вхід...";
      }
      store
        .login({
          email: els.loginEmail.value,
          password: els.loginPassword.value,
          remember: els.loginRemember ? Boolean(els.loginRemember.checked) : false
        })
        .then(function () {
          els.loginPassword.value = "";
          setPasswordVisibility(els.loginPassword, false);
          showDashboard();
        })
        .catch(function (err) {
          els.loginError.textContent = err.message || "Помилка входу";
          els.loginError.hidden = false;
        })
        .then(function () {
          if (els.loginSubmitBtn) {
            els.loginSubmitBtn.disabled = false;
            els.loginSubmitBtn.textContent = "Увійти в кабінет";
          }
        });
    });

    els.logoutBtn.addEventListener("click", function () {
      store.logout();
      showLogin();
    });

    els.tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        activateAdminTab(tab.getAttribute("data-tab"));
      });
    });

    if (els.analyticsPeriodGroup) {
      els.analyticsPeriodGroup.querySelectorAll("[data-analytics-days]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var days = Number(btn.getAttribute("data-analytics-days")) || 30;
          state.analyticsDays = days;
          els.analyticsPeriodGroup.querySelectorAll("[data-analytics-days]").forEach(function (b) {
            b.classList.toggle("is-active", b === btn);
          });
          fetchSiteAnalytics(false);
        });
      });
    }

    if (els.analyticsRefreshBtn) {
      els.analyticsRefreshBtn.addEventListener("click", function () {
        fetchSiteAnalytics(true);
      });
    }

    if (els.analyticsIgnoreSelf && store.setAnalyticsSelfIgnored) {
      els.analyticsIgnoreSelf.addEventListener("change", function (e) {
        var ignored = Boolean(e.target.checked);
        store.setAnalyticsSelfIgnored(ignored);
        showToast(
          ignored
            ? "Ваші перегляди з цього браузера не враховуватимуться"
            : "Тестовий режим: перегляди з цього браузера враховуються"
        );
      });
    }

    if (els.analyticsResetBtn && store.resetSiteAnalytics) {
      els.analyticsResetBtn.addEventListener("click", function () {
        if (!window.confirm("Очистити всю накопичену статистику відвідування сайту?")) return;
        els.analyticsResetBtn.disabled = true;
        store
          .resetSiteAnalytics()
          .then(function () {
            state.carViewsMap = {};
            renderCarsList();
            renderArchiveList();
            showToast("Статистику очищено");
            return fetchSiteAnalytics(false);
          })
          .catch(function (err) {
            handleActionError("Помилка очищення: ", err);
          })
          .then(function () {
            els.analyticsResetBtn.disabled = false;
          });
      });
    }

    function copyAnalyticsSqlToClipboard() {
      fetch("supabase-analytics.sql?v=20261230a", { cache: "no-store" })
        .then(function (res) {
          if (!res.ok) throw new Error("HTTP " + res.status);
          return res.text();
        })
        .then(function (sqlText) {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            return navigator.clipboard.writeText(sqlText);
          }
          var ta = document.createElement("textarea");
          ta.value = sqlText;
          ta.setAttribute("readonly", "readonly");
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          document.body.removeChild(ta);
        })
        .then(function () {
          showToast("Оновлений SQL-скрипт скопійовано — вставте його в Supabase SQL Editor і натисніть Run");
        })
        .catch(function () {
          showToast("Не вдалося скопіювати автоматично — відкрийте файл supabase-analytics.sql");
        });
    }

    if (els.analyticsCopySqlBtn) {
      els.analyticsCopySqlBtn.addEventListener("click", copyAnalyticsSqlToClipboard);
    }

    if (els.adminCopyViewsSqlBtn) {
      els.adminCopyViewsSqlBtn.addEventListener("click", copyAnalyticsSqlToClipboard);
    }

    if (els.adminRecheckViewsBtn) {
      els.adminRecheckViewsBtn.addEventListener("click", function () {
        els.adminRecheckViewsBtn.disabled = true;
        refreshCarViewCounts().then(function () {
          els.adminRecheckViewsBtn.disabled = false;
          if (els.adminViewsSqlBanner && els.adminViewsSqlBanner.hidden) {
            showToast("Перегляди по всіх авто активовано");
          } else {
            showToast("Функція ще не знайдена в Supabase — вставте оновлений SQL у SQL Editor");
          }
        });
      });
    }

    if (els.retryCloudBtn) {
      els.retryCloudBtn.addEventListener("click", function () {
        els.retryCloudBtn.disabled = true;
        refreshState()
          .then(function () {
            if (!state.cloudError) showToast("З'єднання з хмарою відновлено");
            else showToast("Хмара Supabase поки не відповідає");
          })
          .catch(function (err) {
            handleActionError("Помилка: ", err);
          })
          .then(function () {
            els.retryCloudBtn.disabled = false;
          });
      });
    }

    els.carPhotosInput.addEventListener("change", function (e) {
      var files = Array.prototype.slice.call(e.target.files || []);
      if (files.length === 0) return;

      var hasMovFile = files.some(function (f) {
        var name = String((f && f.name) || "");
        var type = String((f && f.type) || "");
        return /\.mov$/i.test(name) || type.indexOf("quicktime") !== -1;
      });

      state.uploadingCount += files.length;
      updateSubmitBtnState();

      Promise.all(
        files.map(function (file) {
          return store.uploadMedia ? store.uploadMedia(file) : store.uploadPhoto(file);
        })
      )
        .then(function (urls) {
          state.photos = state.photos.concat(urls);
          renderPhotoPreviews();
          showToast(
            hasMovFile
              ? "Додано файлів: " + urls.length + " (порада: формат .mp4 краще сумісний із браузерами, ніж .mov)"
              : "Додано файлів: " + urls.length
          );
        })
        .catch(function (err) {
          handleActionError("Помилка медіа: ", err);
        })
        .then(function () {
          els.carPhotosInput.value = "";
          state.uploadingCount = Math.max(0, state.uploadingCount - files.length);
          updateSubmitBtnState();
        });
    });

    function addMediaUrlFromInput() {
      var url = String(els.carPhotoUrl.value || "").trim();
      if (!url) return;
      if (!/^https:\/\/[^\s"'<>]+$/i.test(url) && !/^assets\/[A-Za-z0-9._/-]+$/.test(url)) {
        showToast("Вставте захищене посилання https://... на фото, відео або YouTube");
        els.carPhotoUrl.focus();
        return;
      }
      if (state.photos.indexOf(url) !== -1) {
        showToast("Це медіа-посилання вже додано");
        els.carPhotoUrl.value = "";
        return;
      }
      state.photos.push(url);
      els.carPhotoUrl.value = "";
      renderPhotoPreviews();
    }

    els.addPhotoUrlBtn.addEventListener("click", addMediaUrlFromInput);
    els.carPhotoUrl.addEventListener("keydown", function (e) {
      if (e.key === "Enter") {
        e.preventDefault();
        addMediaUrlFromInput();
      }
    });

    els.carFormCancel.addEventListener("click", resetCarForm);
    if (els.carImportBtn) {
      els.carImportBtn.addEventListener("click", triggerCarImport);
    }
    if (els.carImportInput) {
      els.carImportInput.addEventListener("keydown", function (e) {
        if (e.key === "Enter") {
          e.preventDefault();
          triggerCarImport();
        }
      });
    }
    els.carPrice.addEventListener("input", updateDiscountPreview);
    if (els.carOldPrice) els.carOldPrice.addEventListener("input", updateDiscountPreview);
    if (els.carStatus) els.carStatus.addEventListener("change", updateSubmitBtnState);

    els.carForm.addEventListener("submit", function (e) {
      e.preventDefault();
      if (state.cloudError) {
        showToast("Немає зв'язку з хмарою Supabase — спочатку відновіть з'єднання");
        return;
      }
      if (state.uploadingCount > 0) {
        showToast("Зачекайте завершення завантаження фото/відео");
        return;
      }
      if (state.isSavingCar) return;

      var brand = String(els.carBrand.value || "").trim();
      var model = String(els.carModel.value || "").trim();
      if (!brand) {
        if (els.brandTrigger) {
          els.brandTrigger.classList.add("is-invalid");
          els.brandTrigger.focus();
        }
        if (brandCombo) brandCombo.open();
        showToast("Оберіть або додайте марку авто");
        return;
      }
      if (!model) {
        if (els.modelTrigger) {
          els.modelTrigger.classList.add("is-invalid");
          els.modelTrigger.focus();
        }
        if (modelCombo) modelCombo.open();
        showToast("Оберіть або додайте модель авто");
        return;
      }
      var title = String(els.carTitle.value || "").trim() || (brand + " " + model).trim();
      var mileageNum = Number(els.carMileage.value) || 0;
      var fuel = els.carFuel.value;

      var chosenCover = state.photos[state.coverIndex];
      var firstPhotoIdx = findFirstPhotoIndex(state.photos);
      var firstYtThumb = "";
      for (var mIdx = 0; mIdx < state.photos.length; mIdx++) {
        var ytCandidate = store.getYouTubeThumbUrl ? store.getYouTubeThumbUrl(state.photos[mIdx]) : null;
        if (ytCandidate) {
          firstYtThumb = ytCandidate;
          break;
        }
      }
      var hasCustomMedia = state.photos.length > 0;
      var cover =
        (chosenCover && !isVideo(chosenCover) ? chosenCover : "") ||
        (firstPhotoIdx >= 0 ? state.photos[firstPhotoIdx] : "") ||
        firstYtThumb ||
        "assets/img/car-audi-a3.png";
      var images = hasCustomMedia ? state.photos.slice() : [cover];

      var editingId = els.carId.value;
      var existingCar = null;
      if (editingId) {
        for (var cIdx = 0; cIdx < state.cars.length; cIdx++) {
          if (state.cars[cIdx] && state.cars[cIdx].id === editingId) {
            existingCar = state.cars[cIdx];
            break;
          }
        }
      }

      var nextSortOrder = 0;
      if (existingCar && typeof existingCar.sortOrder === "number" && !isNaN(existingCar.sortOrder)) {
        nextSortOrder = existingCar.sortOrder;
      } else if (state.cars.length > 0) {
        var minSort = 0;
        for (var sIdx = 0; sIdx < state.cars.length; sIdx++) {
          var val = Number(state.cars[sIdx] && state.cars[sIdx].sortOrder);
          if (!isNaN(val) && val < minSort) minSort = val;
        }
        nextSortOrder = minSort - 1;
      }

      var rawSlug = (brand + "-" + model + "-" + els.carYear.value)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
      var id = editingId || ((rawSlug || "car") + "-" + Date.now().toString(36));

      var pricing = resolveCarPricing();
      var carPayload = {
        id: id,
        brand: brand,
        model: model,
        title: title,
        year: Number(els.carYear.value),
        mileageThousandKm: mileageNum,
        mileageText: mileageNum + " тис. км",
        priceUsd: pricing.priceUsd,
        oldPriceUsd: pricing.oldPriceUsd,
        fuel: fuel,
        fuelType: FUEL_TO_TYPE[fuel] || "petrol",
        engineCc: existingCar && existingCar.engineCc != null ? existingCar.engineCc : null,
        engineLabel: String(els.carEngineLabel.value || "").trim(),
        transmission: String(els.carTransmission.value || "").trim(),
        drive: String(els.carDrive.value || "").trim(),
        bodyType: bodyTypeCombo ? bodyTypeCombo.getValue() : String(els.carBodyType.value || "").trim(),
        vehicleType: els.carVehicleType.value || "passenger",
        color: String(els.carColor.value || "").trim(),
        status: els.carStatus.value || "В наявності",
        image: cover,
        images: images,
        description: String(els.carDesc.value || "").trim(),
        sortOrder: nextSortOrder
      };

      state.isSavingCar = true;
      updateSubmitBtnState();

      store
        .upsertCar(carPayload, state.cars)
        .then(function () {
          resetCarForm();
          return refreshState();
        })
        .then(function () {
          if (isAdminCarArchived(carPayload)) {
            showToast("Авто збережено в архів");
          } else {
            showToast(
              hasCustomMedia
                ? "Авто збережено на майданчик"
                : "Авто збережено зі стандартною обкладинкою (додайте власні фото)"
            );
          }
        })
        .catch(function (err) {
          handleActionError("Помилка збереження: ", err);
        })
        .then(function () {
          state.isSavingCar = false;
          updateSubmitBtnState();
        });
    });

    if (els.carsSearch) {
      els.carsSearch.addEventListener("input", renderCarsList);
    }

    if (els.filterBrand) {
      els.filterBrand.addEventListener("change", function (e) {
        state.listFilters.brand = e.target.value;
        renderCarsList();
      });
    }
    if (els.filterBody) {
      els.filterBody.addEventListener("change", function (e) {
        state.listFilters.body = e.target.value;
        renderCarsList();
      });
    }
    if (els.filterFuel) {
      els.filterFuel.addEventListener("change", function (e) {
        state.listFilters.fuel = e.target.value;
        renderCarsList();
      });
    }
    if (els.filterStatus) {
      els.filterStatus.addEventListener("change", function (e) {
        state.listFilters.status = e.target.value;
        renderCarsList();
      });
    }
    if (els.filterSort) {
      els.filterSort.addEventListener("change", function (e) {
        state.listFilters.sort = e.target.value;
        renderCarsList();
      });
    }

    function bindAdminRangePair(cfg) {
      function syncSlider(changedEnd) {
        if (!cfg.sliderMin || !cfg.sliderMax) return;
        var minVal = changedEnd === "min" ? Number(cfg.sliderMin.value) : cfg.getMin();
        var maxVal = changedEnd === "max" ? Number(cfg.sliderMax.value) : cfg.getMax();
        if (changedEnd === "min" && minVal > maxVal) minVal = maxVal;
        if (changedEnd === "max" && maxVal < minVal) maxVal = minVal;
        cfg.setMin(minVal);
        cfg.setMax(maxVal);
        cfg.markTouched();
        updateAdminDualRangeUI();
        if (cfg.numFrom) cfg.numFrom.value = String(cfg.getMin());
        if (cfg.numTo) cfg.numTo.value = String(cfg.getMax());
        renderCarsList();
      }

      function applyManual(side, isCommit) {
        var inputEl = side === "from" ? cfg.numFrom : cfg.numTo;
        if (!inputEl) return;
        var minBound = cfg.getMinBound();
        var maxBound = cfg.getMaxBound();
        var rawText = String(inputEl.value || "").trim();

        if (!rawText) {
          if (!isCommit) return;
          if (side === "from") cfg.setMin(minBound);
          else cfg.setMax(maxBound);
          cfg.markTouched();
          inputEl.value = String(side === "from" ? cfg.getMin() : cfg.getMax());
          updateAdminDualRangeUI();
          renderCarsList();
          return;
        }

        var parsed = Math.round(Number(rawText));
        if (!Number.isFinite(parsed)) return;

        if (!isCommit) {
          if (parsed < minBound || parsed > maxBound) return;
          if (side === "from") {
            cfg.setMin(parsed);
            if (parsed > cfg.getMax()) cfg.setMax(parsed);
          } else {
            cfg.setMax(parsed);
            if (parsed < cfg.getMin()) cfg.setMin(parsed);
          }
          cfg.markTouched();
          updateAdminDualRangeUI();
          renderCarsList();
          return;
        }

        var clamped = Math.max(minBound, Math.min(maxBound, parsed));
        if (side === "from") {
          cfg.setMin(clamped);
          if (clamped > cfg.getMax()) cfg.setMax(clamped);
        } else {
          cfg.setMax(clamped);
          if (clamped < cfg.getMin()) cfg.setMin(clamped);
        }
        cfg.markTouched();
        if (cfg.numFrom) cfg.numFrom.value = String(cfg.getMin());
        if (cfg.numTo) cfg.numTo.value = String(cfg.getMax());
        updateAdminDualRangeUI();
        renderCarsList();
      }

      if (cfg.sliderMin && cfg.sliderMax && cfg.sliderMin.parentNode) {
        var rangeWrap = cfg.sliderMin.parentNode;
        function prioritizeClosestAdminThumb(clientX) {
          if (!Number.isFinite(clientX)) return;
          var rect = rangeWrap.getBoundingClientRect();
          if (!rect || rect.width <= 0) return;
          var minBound = cfg.getMinBound();
          var maxBound = cfg.getMaxBound();
          var span = maxBound - minBound;
          if (span <= 0) return;
          var ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
          var pointerVal = minBound + ratio * span;
          var curMin = cfg.getMin();
          var curMax = cfg.getMax();
          var pickMin;
          if (curMin === curMax) {
            pickMin = pointerVal < curMin || (pointerVal === curMin && curMin >= maxBound);
          } else {
            pickMin = Math.abs(pointerVal - curMin) <= Math.abs(pointerVal - curMax);
          }
          cfg.sliderMin.style.zIndex = pickMin ? "4" : "2";
          cfg.sliderMax.style.zIndex = pickMin ? "3" : "4";
        }

        rangeWrap.addEventListener("mousemove", function (e) {
          if (e.buttons) return;
          prioritizeClosestAdminThumb(e.clientX);
        });
        rangeWrap.addEventListener(
          "touchstart",
          function (e) {
            if (e.touches && e.touches.length === 1) {
              prioritizeClosestAdminThumb(e.touches[0].clientX);
            }
          },
          { passive: true }
        );
      }

      if (cfg.sliderMin) {
        cfg.sliderMin.addEventListener("input", function () { syncSlider("min"); });
        cfg.sliderMin.addEventListener("change", function () { syncSlider("min"); });
      }
      if (cfg.sliderMax) {
        cfg.sliderMax.addEventListener("input", function () { syncSlider("max"); });
        cfg.sliderMax.addEventListener("change", function () { syncSlider("max"); });
      }

      [
        { el: cfg.numFrom, side: "from" },
        { el: cfg.numTo, side: "to" }
      ].forEach(function (pair) {
        if (!pair.el) return;
        pair.el.addEventListener("input", function () { applyManual(pair.side, false); });
        pair.el.addEventListener("change", function () { applyManual(pair.side, true); });
        pair.el.addEventListener("blur", function () { applyManual(pair.side, true); });
        pair.el.addEventListener("keydown", function (e) {
          if (e.key === "Enter") {
            e.preventDefault();
            applyManual(pair.side, true);
            pair.el.blur();
          }
        });
      });
    }

    bindAdminRangePair({
      sliderMin: els.filterYearMin,
      sliderMax: els.filterYearMax,
      numFrom: els.filterYearFrom,
      numTo: els.filterYearTo,
      getMinBound: function () { return state.listBounds.minYear; },
      getMaxBound: function () { return state.listBounds.maxYear; },
      getMin: function () { return state.listFilters.yearMin; },
      getMax: function () { return state.listFilters.yearMax; },
      setMin: function (v) { state.listFilters.yearMin = v; },
      setMax: function (v) { state.listFilters.yearMax = v; },
      markTouched: function () { state.listFilters.yearTouched = true; }
    });

    bindAdminRangePair({
      sliderMin: els.filterPriceMin,
      sliderMax: els.filterPriceMax,
      numFrom: els.filterPriceFrom,
      numTo: els.filterPriceTo,
      getMinBound: function () { return state.listBounds.minPrice; },
      getMaxBound: function () { return state.listBounds.maxPrice; },
      getMin: function () { return state.listFilters.priceMin; },
      getMax: function () { return state.listFilters.priceMax; },
      setMin: function (v) { state.listFilters.priceMin = v; },
      setMax: function (v) { state.listFilters.priceMax = v; },
      markTouched: function () { state.listFilters.priceTouched = true; }
    });

    if (els.resetFiltersBtn) {
      els.resetFiltersBtn.addEventListener("click", resetAdminFilters);
    }

    if (els.archiveSearch) {
      els.archiveSearch.addEventListener("input", renderArchiveList);
    }
    if (els.archiveFilterBrand) {
      els.archiveFilterBrand.addEventListener("change", function (e) {
        state.archiveFilters.brand = e.target.value;
        renderArchiveList();
      });
    }
    if (els.archiveFilterReason) {
      els.archiveFilterReason.addEventListener("change", function (e) {
        state.archiveFilters.reason = e.target.value;
        renderArchiveList();
      });
    }
    if (els.archiveFilterFuel) {
      els.archiveFilterFuel.addEventListener("change", function (e) {
        state.archiveFilters.fuel = e.target.value;
        renderArchiveList();
      });
    }
    if (els.archiveFilterSort) {
      els.archiveFilterSort.addEventListener("change", function (e) {
        state.archiveFilters.sort = e.target.value;
        renderArchiveList();
      });
    }
    if (els.archiveResetFiltersBtn) {
      els.archiveResetFiltersBtn.addEventListener("click", resetArchiveFilters);
    }

    els.settingsForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var prevCfg = state.config || {};
      var nextUsd = Number(els.setRateUsd.value) || 44.93;
      var nextEur = Number(els.setRateEur.value) || 1.11044;
      var autoSyncEnabled = els.setRatesAutoSync ? Boolean(els.setRatesAutoSync.checked) : true;
      var ratesEditedManually =
        !prevCfg.rates ||
        Math.abs(nextUsd - Number(prevCfg.rates.usdToUah)) > 0.0001 ||
        Math.abs(nextEur - Number(prevCfg.rates.eurToUsd)) > 0.000001;

      var rawPhone2Display = els.setPhone2Display ? els.setPhone2Display.value.trim() : "";
      var rawPhone2Href = els.setPhone2Href ? els.setPhone2Href.value.trim() : "";
      if (!rawPhone2Display) {
        rawPhone2Href = "";
      } else if (!rawPhone2Href) {
        var digits2 = rawPhone2Display.replace(/[^\d+]/g, "");
        if (digits2.indexOf("0") === 0 && digits2.length === 10) {
          digits2 = "+38" + digits2;
        } else if (digits2.indexOf("380") === 0) {
          digits2 = "+" + digits2;
        }
        rawPhone2Href = digits2 ? "tel:" + digits2 : "";
      } else if (rawPhone2Href.indexOf("tel:") !== 0) {
        rawPhone2Href = "tel:" + rawPhone2Href.replace(/[^\d+]/g, "");
      }

      var patch = buildSettingsPayload(prevCfg, {
        phoneDisplay: els.setPhoneDisplay.value.trim(),
        phoneHref: els.setPhoneHref.value.trim(),
        phone2Display: rawPhone2Display,
        phone2Href: rawPhone2Href,
        telegramUrl: els.setTelegramUrl.value.trim(),
        workHours: els.setWorkHours.value.trim(),
        city: els.setCity.value.trim(),
        rates: {
          usdToUah: nextUsd,
          eurToUsd: nextEur
        },
        ratesAutoSync: autoSyncEnabled,
        ratesSource: !autoSyncEnabled || ratesEditedManually ? "Вручну" : (prevCfg.ratesSource || "НБУ"),
        ratesExchangeDate: !autoSyncEnabled || ratesEditedManually ? "" : (prevCfg.ratesExchangeDate || ""),
        ratesUpdatedAt: prevCfg.ratesUpdatedAt || ""
      });

      try {
        if (els.setLocalPassword.value.trim()) {
          store.setLocalPassword(els.setLocalPassword.value.trim());
        }
      } catch (err) {
        showToast(err.message);
        return;
      }

      store
        .saveSettings(patch)
        .then(function () {
          return refreshState();
        })
        .then(function () {
          showToast("Контакти та курси збережено");
        })
        .catch(function (err) {
          handleActionError("Помилка: ", err);
        });
    });

    if (els.syncNbuRatesBtn) {
      els.syncNbuRatesBtn.addEventListener("click", function () {
        if (!store.syncNbuRatesNow) return;
        els.syncNbuRatesBtn.disabled = true;
        els.syncNbuRatesBtn.textContent = "Оновлення з НБУ...";
        store
          .syncNbuRatesNow()
          .then(function (res) {
            return refreshState().then(function () {
              showToast(
                "Курс НБУ оновлено (" +
                  (res.exchangeDate || "") +
                  "): 1 $ = " +
                  res.usdToUah +
                  " ₴"
              );
            });
          })
          .catch(function (err) {
            handleActionError("Помилка НБУ: ", err);
          })
          .then(function () {
            els.syncNbuRatesBtn.disabled = false;
            els.syncNbuRatesBtn.textContent = "Оновити курс з НБУ зараз";
          });
      });
    }

    if (els.syncCloudBtn) {
      els.syncCloudBtn.addEventListener("click", function () {
        if (!window.confirm("Перенести всі локальні авто, фото та налаштування в базу Supabase?")) return;
        els.syncCloudBtn.disabled = true;
        els.syncCloudBtn.textContent = "Перенесення у хмару...";
        store
          .syncLocalDataToCloud()
          .then(function (result) {
            return refreshState().then(function () {
              if (result && result.skipped) {
                showToast("Каталог уже в Supabase — зайвих перенесень не потрібно");
              } else {
                showToast("Перенесено авто у Supabase: " + result.count);
              }
            });
          })
          .catch(function (err) {
            handleActionError("Помилка міграції: ", err);
          })
          .then(function () {
            els.syncCloudBtn.disabled = false;
            els.syncCloudBtn.textContent = "Перенести локальні авто в Supabase";
          });
      });
    }

    if (els.cleanupStorageBtn) {
      els.cleanupStorageBtn.addEventListener("click", function () {
        if (state.cloudError) {
          showToast("Немає зв'язку з хмарою Supabase — спочатку відновіть з'єднання");
          return;
        }
        els.cleanupStorageBtn.disabled = true;
        els.cleanupStorageBtn.textContent = "Очищення Storage...";
        store
          .cleanupOrphanedStorageFiles({
            minAgeMs: 60 * 60 * 1000,
            excludeUrls: state.photos
          })
          .then(function (res) {
            if (res.deleted > 0) {
              showToast(
                "Видалено зайвих файлів: " +
                  res.deleted +
                  " (звільнено " +
                  formatBytesMb(res.freedBytes) +
                  ")"
              );
            } else {
              showToast("Зайвих файлів у Storage не знайдено");
            }
          })
          .catch(function (err) {
            handleActionError("Помилка очищення: ", err);
          })
          .then(function () {
            els.cleanupStorageBtn.disabled = false;
            els.cleanupStorageBtn.textContent = "Очистити зайві файли в Storage";
          });
      });
    }

    els.exportDataJsBtn.addEventListener("click", function () {
      var code = store.buildExportDataJs(state.config, state.cars);
      var blob = new Blob([code], { type: "application/javascript;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = "data.js";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast("Файл data.js завантажено");
    });

    els.resetLocalBtn.addEventListener("click", function () {
      if (!window.confirm("Повернути стандартний список авто та контактів з data.js?")) return;
      store.resetLocalData().then(function () {
        resetCarForm();
        return refreshState();
      }).then(function () {
        showToast("Локальні зміни скинуто");
      });
    });
  }

  function init() {
    cacheElements();
    initVehicleComboboxes();
    initAdminFilterCustomSelects();
    updateModeUi();
    resetCarForm();
    bindEvents();

    document.addEventListener("click", function (e) {
      if (!e.target || !e.target.closest) {
        closeAllAdminCombos(null);
        return;
      }
      if (!e.target.closest(".admin-combobox")) {
        adminCombos.forEach(function (combo) { combo.close(); });
      }
      if (!e.target.closest(".filter-slot")) {
        closeAllAdminFilterSelects(null);
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        closeAllAdminCombos(null);
        closeAllAdminFilterSelects(null);
      }
    });

    var sess = store.getSession();
    var sb = store.getSupabaseConfig();
    if (sess && sb.configured && sess.mode === "supabase") {
      if (store.ensureValidSession) {
        els.loginView.hidden = true;
        store
          .ensureValidSession()
          .then(function () {
            return store.verifyAdminAccess ? store.verifyAdminAccess() : true;
          })
          .then(
            function () {
              showDashboard();
            },
            function (err) {
              showLogin();
              if (err && err.message) showToast(err.message);
            }
          );
      } else {
        showDashboard();
      }
    } else if (sess && !sb.configured && sess.mode === "local") {
      showDashboard();
    } else {
      showLogin();
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
