(function () {
  "use strict";

  var config = window.LUBE_AVTO_CONFIG || {};
  var cars = Array.isArray(window.CARS_DATA) ? window.CARS_DATA : [];
  var locations = Array.isArray(window.AUCTION_LOCATIONS) ? window.AUCTION_LOCATIONS : [];
  var calcEngine = window.LubeAvtoCalculator;

  var state = {
    filters: {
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
    bounds: {
      minYear: 2010,
      maxYear: 2026,
      minPrice: 0,
      maxPrice: 50000
    },
    lastCalculation: null,
    lastFocusedEl: null,
    lightboxReturnFocusEl: null,
    lightboxZoom: 1,
    lightboxPanX: 0,
    lightboxPanY: 0,
    modalGallery: [],
    modalGalleryIndex: 0
  };

  var els = {};
  var customSelects = [];

  function formatSpaceNumber(num) {
    var rounded = Math.round(Number(num) || 0);
    return String(rounded).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  }

  function formatUsdBadge(num) {
    return Math.round(Number(num) || 0) + "$";
  }

  function formatUsdSpaced(num) {
    return formatSpaceNumber(num) + "$";
  }

  function formatUsdShowcase(num) {
    return formatSpaceNumber(num) + " $";
  }

  function hasCarDiscount(car) {
    return Boolean(car && Number(car.oldPriceUsd) > Number(car.priceUsd) && Number(car.priceUsd) > 0);
  }

  function formatUah(num) {
    return "≈ " + formatSpaceNumber(num) + " ₴";
  }

  function showToast(message) {
    if (!els.toast) return;
    els.toast.textContent = message;
    els.toast.hidden = false;
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(function () {
      els.toast.hidden = true;
    }, 3200);
  }

  function cacheElements() {
    els.headerPhone = document.getElementById("header-phone-link");
    els.headerTg = document.getElementById("header-telegram-link");
    els.mobilePhone = document.getElementById("mobile-phone-link");
    els.mobilePhone2 = document.getElementById("mobile-phone2-link");
    els.mobileTg = document.getElementById("mobile-telegram-link");
    els.footerPhone = document.getElementById("footer-phone-link");
    els.footerPhone2 = document.getElementById("footer-phone2-link");
    els.footerTg = document.getElementById("footer-tg-link");
    els.footerCity = document.getElementById("footer-city");
    els.footerHours = document.getElementById("footer-hours");
    els.currentYear = document.getElementById("current-year");

    els.siteHeader = document.getElementById("site-header");
    els.burgerBtn = document.getElementById("burger-btn");
    els.mobileMenu = document.getElementById("mobile-menu");
    els.navLinks = document.querySelectorAll("[data-nav]");

    els.lotFilters = document.getElementById("lot-filters");
    els.filterBrand = document.getElementById("filter-brand");
    els.filterBody = document.getElementById("filter-body");
    els.filterFuel = document.getElementById("filter-fuel");
    els.filterStatus = document.getElementById("filter-status");
    els.filterYearSlot = document.getElementById("filter-year-slot");
    els.filterYearFrom = document.getElementById("filter-year-from");
    els.filterYearTo = document.getElementById("filter-year-to");
    els.filterYearFill = document.getElementById("filter-year-fill");
    els.filterYearMin = document.getElementById("filter-year-min");
    els.filterYearMax = document.getElementById("filter-year-max");
    els.filterPriceSlot = document.getElementById("filter-price-slot");
    els.filterPriceFrom = document.getElementById("filter-price-from");
    els.filterPriceTo = document.getElementById("filter-price-to");
    els.filterPriceFill = document.getElementById("filter-price-fill");
    els.filterPriceMin = document.getElementById("filter-price-min");
    els.filterPriceMax = document.getElementById("filter-price-max");
    els.filterSort = document.getElementById("filter-sort");
    els.carsCount = document.getElementById("cars-count");
    els.resetFiltersBtn = document.getElementById("reset-filters-btn");
    els.emptyResetBtn = document.getElementById("empty-reset-btn");
    els.carsGrid = document.getElementById("cars-grid");
    els.carsEmpty = document.getElementById("cars-empty");

    els.modal = document.getElementById("car-modal");
    els.modalCard = els.modal ? els.modal.querySelector(".modal-card") : null;
    els.modalBody = els.modal ? els.modal.querySelector(".modal-body") : null;
    els.modalClose = document.getElementById("modal-close-btn");
    els.modalImg = document.getElementById("modal-car-img");
    els.modalVideo = document.getElementById("modal-car-video");
    els.modalIframe = document.getElementById("modal-car-iframe");
    els.modalGalleryPrev = document.getElementById("modal-gallery-prev");
    els.modalGalleryNext = document.getElementById("modal-gallery-next");
    els.modalPhotoExpand = document.getElementById("modal-photo-expand");
    els.modalGalleryThumbs = document.getElementById("modal-gallery-thumbs");
    els.lightbox = document.getElementById("photo-lightbox");
    els.lightboxStage = document.getElementById("lightbox-stage");
    els.lightboxImg = document.getElementById("lightbox-img");
    els.lightboxCounter = document.getElementById("lightbox-counter");
    els.lightboxZoomIn = document.getElementById("lightbox-zoom-in");
    els.lightboxZoomOut = document.getElementById("lightbox-zoom-out");
    els.lightboxZoomReset = document.getElementById("lightbox-zoom-reset");
    els.lightboxClose = document.getElementById("lightbox-close-btn");
    els.lightboxPrev = document.getElementById("lightbox-prev");
    els.lightboxNext = document.getElementById("lightbox-next");
    els.modalStatus = document.getElementById("modal-car-status");
    els.modalTitle = document.getElementById("modal-car-title");
    els.modalOldPrice = document.getElementById("modal-car-old-price");
    els.modalPriceUsd = document.getElementById("modal-car-price-usd");
    els.modalPriceUah = document.getElementById("modal-car-price-uah");
    els.modalDiscountBadge = document.getElementById("modal-car-discount-badge");
    els.modalSpecs = document.getElementById("modal-car-specs");
    els.modalDesc = document.getElementById("modal-car-desc");
    els.modalPhone = document.getElementById("modal-phone-btn");
    els.modalPhone2 = document.getElementById("modal-phone2-btn");
    els.modalTg = document.getElementById("modal-tg-btn");

    // 3-column Lube Avto calculator elements
    els.calcForm = document.getElementById("calc-form");
    els.calcRecalcBtn = document.getElementById("calc-recalc-btn");
    els.calcClearBtn = document.getElementById("calc-clear-btn");

    els.calcArrivalPort = document.getElementById("calc-arrival-port");
    els.calcVehicleType = document.getElementById("calc-vehicle-type");
    els.calcFuelType = document.getElementById("calc-fuel-type");
    els.calcYear = document.getElementById("calc-year");
    els.calcEngineLitersWrap = document.getElementById("calc-engine-liters-wrap");
    els.calcEngineLiters = document.getElementById("calc-engine-liters");
    els.calcMotoCcWrap = document.getElementById("calc-moto-cc-wrap");
    els.calcMotoCc = document.getElementById("calc-moto-cc");
    els.calcBatteryWrap = document.getElementById("calc-battery-wrap");
    els.calcBatteryKwh = document.getElementById("calc-battery-kwh");
    els.calcPrice = document.getElementById("calc-price");

    els.calcAuction = document.getElementById("calc-auction");
    els.calcLocation = document.getElementById("calc-location");
    els.locationCombobox = document.getElementById("location-combobox");
    els.locationTrigger = document.getElementById("location-trigger");
    els.locationTriggerText = document.getElementById("location-trigger-text");
    els.locationPopover = document.getElementById("location-popover");
    els.locationSearch = document.getElementById("location-search");
    els.locationList = document.getElementById("location-list");
    els.calcCustomUsaWrap = document.getElementById("calc-custom-usa-wrap");
    els.calcCustomUsaFee = document.getElementById("calc-custom-usa-fee");
    els.calcCustomPort = document.getElementById("calc-custom-port");
    els.calcDocs = document.getElementById("calc-docs");

    els.resAuctionFee = document.getElementById("res-auction-fee");
    els.resDeliveryUsa = document.getElementById("res-delivery-usa");
    els.resExportDocs = document.getElementById("res-export-docs");
    els.labelSeaFreight = document.getElementById("label-sea-freight");
    els.resSeaFreight = document.getElementById("res-sea-freight");

    els.rowUnloadKlaipeda = document.getElementById("row-unload-klaipeda");
    els.resUnloadKlaipeda = document.getElementById("res-unload-klaipeda");
    els.rowKlaipedaLviv = document.getElementById("row-klaipeda-lviv");
    els.resKlaipedaLviv = document.getElementById("res-klaipeda-lviv");
    els.rowDeliveryCustoms = document.getElementById("row-delivery-customs");
    els.resDeliveryCustoms = document.getElementById("res-delivery-customs");
    els.rowOdessaUnload = document.getElementById("row-odessa-unload");
    els.resOdessaUnload = document.getElementById("res-odessa-unload");

    els.resBorderSpec = document.getElementById("res-border-spec");
    els.resExcise = document.getElementById("res-excise");
    els.resImportDuty = document.getElementById("res-import-duty");
    els.resVat = document.getElementById("res-vat");
    els.rowNonVatFee = document.getElementById("row-non-vat-fee");
    els.resNonVatFee = document.getElementById("res-non-vat-fee");
    els.rowBrokerFee = document.getElementById("row-broker-fee");
    els.resBrokerFee = document.getElementById("res-broker-fee");
    els.resLubeCommission = document.getElementById("res-lube-commission");
    els.calcInsurance = document.getElementById("calc-insurance");
    els.resInsurance = document.getElementById("res-insurance");

    els.calcCommercialWarning = document.getElementById("calc-commercial-warning");
    els.calcOdessaWarning = document.getElementById("calc-odessa-warning");

    els.calcWireFee = document.getElementById("calc-wire-fee");
    els.labelWireFee = document.getElementById("label-wire-fee");
    els.resWireFee = document.getElementById("res-wire-fee");
    els.resTotalUsd = document.getElementById("res-total-usd");
    els.resTotalUah = document.getElementById("res-total-uah");

    els.copyEstimateBtn = document.getElementById("copy-estimate-btn");
    els.sendCalcTgBtn = document.getElementById("send-calc-tg-btn");
    els.aboutCity = document.getElementById("about-city");
    els.aboutAddressNote = document.getElementById("about-address-note");
    els.aboutHours = document.getElementById("about-work-hours");
    els.aboutPhone = document.getElementById("about-phone-link");
    els.aboutPhone2 = document.getElementById("about-phone2-link");
    els.aboutServicesPhone = document.getElementById("about-services-phone-btn");
    els.lotHeroPhone = document.getElementById("lot-hero-phone-btn");
    els.lotCtaPhone = document.getElementById("lot-cta-phone-btn");
    els.aboutTg = document.getElementById("about-tg-link");
    els.aboutLiveCars = document.getElementById("about-live-cars");
    els.lotHeroMetaText = document.getElementById("lot-hero-meta-text");
    els.toast = document.getElementById("toast");
  }

  function hasLotDom() {
    return Boolean(els.carsGrid && els.filterBrand && els.filterFuel && els.filterSort);
  }

  function hasCalcDom() {
    return Boolean(els.calcForm && els.calcYear && els.calcEngineLiters);
  }

  function sanitizeHref(rawUrl, allowedProtocols, fallback) {
    var val = String(rawUrl || "").trim();
    if (!val) return fallback;
    if (/^(assets\/|\.\/|\/(?!\/))/i.test(val)) return val;
    var protoMatch = val.match(/^([a-z][a-z0-9+.-]*):/i);
    if (!protoMatch) return fallback;
    var proto = protoMatch[1].toLowerCase();
    return allowedProtocols.indexOf(proto) !== -1 ? val : fallback;
  }

  function appendQueryParam(url, key, value) {
    var raw = String(url || "");
    var hashIdx = raw.indexOf("#");
    var hash = hashIdx !== -1 ? raw.slice(hashIdx) : "";
    var base = hashIdx !== -1 ? raw.slice(0, hashIdx) : raw;
    var sep = base.indexOf("?") !== -1 ? "&" : "?";
    return base + sep + encodeURIComponent(key) + "=" + encodeURIComponent(value) + hash;
  }

  function hydrateAboutStats() {
    if (els.aboutLiveCars) els.aboutLiveCars.textContent = String(getCarsForPage("lot").length);
  }

  function deriveTelHref(rawHref, rawDisplay) {
    var trimmedHref = String(rawHref || "").trim();
    if (trimmedHref) {
      return sanitizeHref(
        trimmedHref.indexOf("tel:") === 0 ? trimmedHref : "tel:" + trimmedHref.replace(/[^\d+]/g, ""),
        ["tel"],
        ""
      );
    }
    var digits = String(rawDisplay || "").replace(/[^\d+]/g, "");
    if (!digits) return "";
    if (digits.indexOf("0") === 0 && digits.length === 10) digits = "+38" + digits;
    else if (digits.indexOf("380") === 0) digits = "+" + digits;
    return sanitizeHref("tel:" + digits, ["tel"], "");
  }

  function closeHeaderPhonePopover() {
    if (!els.headerPhonePopover || els.headerPhonePopover.hidden) return;
    els.headerPhonePopover.hidden = true;
    if (els.headerPhone) els.headerPhone.setAttribute("aria-expanded", "false");
  }

  function ensureHeaderPhonePopover() {
    if (els.headerPhonePopover || !els.headerPhone || !els.headerPhone.parentNode) return;
    var parent = els.headerPhone.parentNode;
    var pop = document.createElement("div");
    pop.className = "header-phone-popover";
    pop.id = "header-phone-popover";
    pop.hidden = true;
    pop.setAttribute("role", "menu");
    pop.setAttribute("aria-label", "Вибір номера телефону");

    var label = document.createElement("div");
    label.className = "header-phone-popover__label";
    label.textContent = "Оберіть номер";
    pop.appendChild(label);

    var opt1 = document.createElement("a");
    opt1.className = "header-phone-popover__item";
    opt1.id = "header-phone-opt-1";
    opt1.setAttribute("role", "menuitem");
    opt1.addEventListener("click", closeHeaderPhonePopover);
    pop.appendChild(opt1);

    var opt2 = document.createElement("a");
    opt2.className = "header-phone-popover__item";
    opt2.id = "header-phone-opt-2";
    opt2.setAttribute("role", "menuitem");
    opt2.addEventListener("click", closeHeaderPhonePopover);
    pop.appendChild(opt2);

    parent.appendChild(pop);
    els.headerPhonePopover = pop;
    els.headerPhoneOpt1 = opt1;
    els.headerPhoneOpt2 = opt2;

    els.headerPhone.addEventListener("click", function (e) {
      if (!els.headerPhoneOpt2 || els.headerPhoneOpt2.hidden) return;
      e.preventDefault();
      e.stopPropagation();
      var willOpen = els.headerPhonePopover.hidden;
      closeAllDropdowns(els.headerPhonePopover);
      els.headerPhonePopover.hidden = !willOpen;
      els.headerPhone.setAttribute("aria-expanded", String(willOpen));
    });
  }

  function hydrateContacts() {
    var phoneHref = sanitizeHref(config.phoneHref, ["tel"], "tel:+380677002300");
    var phoneDisplay = config.phoneDisplay || "+38 (067) 700 2300";
    var phone2Display = config.phone2Display != null ? String(config.phone2Display).trim() : "+38 (063) 700 2300";
    var phone2Href = phone2Display ? deriveTelHref(config.phone2Href, phone2Display) : "";
    var hasSecondPhone = Boolean(phone2Display && phone2Href);
    var tgUrl = sanitizeHref(config.telegramUrl, ["https", "http"], "https://t.me/+380677002300");

    ensureHeaderPhonePopover();

    [els.headerPhone, els.aboutServicesPhone, els.lotHeroPhone, els.lotCtaPhone].forEach(function (el) {
      if (el) el.href = phoneHref;
    });

    if (els.headerPhone) {
      if (hasSecondPhone) {
        els.headerPhone.setAttribute("aria-haspopup", "menu");
        if (!els.headerPhone.hasAttribute("aria-expanded")) {
          els.headerPhone.setAttribute("aria-expanded", "false");
        }
      } else {
        els.headerPhone.removeAttribute("aria-haspopup");
        els.headerPhone.removeAttribute("aria-expanded");
        closeHeaderPhonePopover();
      }
    }

    if (els.headerPhoneOpt1) {
      els.headerPhoneOpt1.href = phoneHref;
      els.headerPhoneOpt1.textContent = phoneDisplay;
    }
    if (els.headerPhoneOpt2) {
      els.headerPhoneOpt2.hidden = !hasSecondPhone;
      if (hasSecondPhone) {
        els.headerPhoneOpt2.href = phone2Href;
        els.headerPhoneOpt2.textContent = phone2Display;
      }
    }

    [els.mobilePhone, els.modalPhone, els.footerPhone, els.aboutPhone].forEach(function (el) {
      if (!el) return;
      el.href = phoneHref;
      el.textContent = phoneDisplay;
    });

    [els.mobilePhone2, els.modalPhone2, els.footerPhone2, els.aboutPhone2].forEach(function (el) {
      if (!el) return;
      el.hidden = !hasSecondPhone;
      if (hasSecondPhone) {
        el.href = phone2Href;
        el.textContent = phone2Display;
      }
    });

    [els.headerTg, els.mobileTg, els.footerTg, els.sendCalcTgBtn, els.aboutTg].forEach(function (el) {
      if (el) el.href = tgUrl;
    });

    if (els.footerCity && config.city) {
      els.footerCity.textContent = config.city;
    }
    if (els.footerHours && config.workHours) {
      els.footerHours.textContent = config.workHours;
    }
    if (els.aboutCity && config.city) {
      els.aboutCity.textContent = config.city;
    }
    if (els.aboutAddressNote && config.addressNote) {
      els.aboutAddressNote.textContent = config.addressNote;
    }
    if (els.aboutHours && config.workHours) {
      els.aboutHours.textContent = config.workHours;
    }
    if (els.lotHeroMetaText && (config.city || config.workHours)) {
      var shortCity = config.city ? String(config.city).split(",")[0].trim() : "м. Мостиська";
      els.lotHeroMetaText.textContent = shortCity + " · " + (config.workHours || "Пн–Нд: 10:00 – 18:00");
    }
    if (els.currentYear) {
      els.currentYear.textContent = String(new Date().getFullYear());
    }
    hydrateAboutStats();
  }

  function resetSelectToAllOption(selectEl) {
    if (!selectEl) return;
    var allOption = null;
    var opts = Array.prototype.slice.call(selectEl.options || selectEl.children || []);
    for (var i = 0; i < opts.length; i++) {
      if (opts[i].value === "all") {
        allOption = opts[i];
        break;
      }
    }
    selectEl.innerHTML = "";
    if (allOption) {
      selectEl.appendChild(allOption);
    } else {
      var fallbackOpt = document.createElement("option");
      fallbackOpt.value = "all";
      fallbackOpt.textContent = "Усі";
      selectEl.appendChild(fallbackOpt);
    }
    selectEl.value = "all";
  }

  var BODY_FALLBACK_BY_TYPE = {
    passenger: "Легковий",
    crossover: "Кросовер",
    suv: "Позашляховик",
    van: "Бус / Пікап",
    moto: "Мотоцикл"
  };

  var CANONICAL_STATUSES = ["В наявності", "В дорозі", "Бронь"];

  function capitalizeLabel(text) {
    var str = String(text || "").trim();
    if (!str) return "";
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  function getCarBodyLabel(car) {
    var body = String((car && car.bodyType) || "").trim();
    if (!body && car && car.vehicleType) {
      body = BODY_FALLBACK_BY_TYPE[car.vehicleType] || "";
    }
    return capitalizeLabel(body);
  }

  function getCarStatusLabel(car) {
    return capitalizeLabel((car && car.status) || "");
  }

  function getCurrentPageName() {
    return String((document.body && document.body.getAttribute("data-page")) || "")
      .trim()
      .toLowerCase();
  }

  function isCarArchived(car) {
    if (!car) return false;
    if (window.LubeAvtoStore && typeof window.LubeAvtoStore.isArchivedCar === "function") {
      return window.LubeAvtoStore.isArchivedCar(car);
    }
    var st = getCarStatusLabel(car).trim().toLowerCase();
    return Boolean(car.isArchived) || st === "архів" || st === "продано";
  }

  function isCarInTransit(car) {
    if (isCarArchived(car)) return false;
    return getCarStatusLabel(car).trim().toLowerCase() === "в дорозі";
  }

  function isCarAvailableOnLot(car) {
    if (isCarArchived(car)) return false;
    var status = getCarStatusLabel(car).trim().toLowerCase();
    return !status || status === "в наявності";
  }

  function getCarsForPage(pageName) {
    var activeCars = cars.filter(function (c) {
      return !isCarArchived(c);
    });
    var page = String(pageName || getCurrentPageName() || "").trim().toLowerCase();
    if (page === "transit") {
      return activeCars.filter(isCarInTransit);
    }
    if (page === "lot") {
      return activeCars.filter(isCarAvailableOnLot);
    }
    return activeCars;
  }

  function populateSelectFromMap(selectEl, labelMap, keys, prevValue) {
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

  function initFilterOptions() {
    if (!hasLotDom()) return;
    var pageCars = getCarsForPage();
    var prevBrand = String(els.filterBrand ? els.filterBrand.value || "all" : "all").toLowerCase();
    var prevBody = String(els.filterBody ? els.filterBody.value || "all" : "all").toLowerCase();
    var prevFuel = String(els.filterFuel ? els.filterFuel.value || "all" : "all").toLowerCase();
    var prevStatus = String(els.filterStatus ? els.filterStatus.value || "all" : "all").toLowerCase();

    resetSelectToAllOption(els.filterBrand);
    resetSelectToAllOption(els.filterBody);
    resetSelectToAllOption(els.filterFuel);
    if (els.filterStatus) resetSelectToAllOption(els.filterStatus);

    var brandMap = {};
    var bodyMap = {};
    var fuelMap = {};
    var statusMap = {};

    if (els.filterStatus) {
      CANONICAL_STATUSES.forEach(function (st) {
        statusMap[st.toLowerCase()] = st;
      });
    }

    pageCars.forEach(function (car) {
      var rawBrand = String(car.brand || "").trim();
      var brandKey = rawBrand.toLowerCase();
      if (brandKey && !brandMap[brandKey]) brandMap[brandKey] = rawBrand;

      var bodyLabel = getCarBodyLabel(car);
      var bodyKey = bodyLabel.toLowerCase();
      if (bodyKey && !bodyMap[bodyKey]) bodyMap[bodyKey] = bodyLabel;

      var rawFuel = capitalizeLabel(car.fuel);
      var fuelKey = rawFuel.toLowerCase();
      if (fuelKey && !fuelMap[fuelKey]) fuelMap[fuelKey] = rawFuel;

      if (els.filterStatus) {
        var statusLabel = getCarStatusLabel(car);
        var statusKey = statusLabel.toLowerCase();
        if (statusKey && !statusMap[statusKey]) statusMap[statusKey] = statusLabel;
      }
    });

    var sortUk = function (map) {
      return Object.keys(map).sort(function (a, b) {
        return map[a].localeCompare(map[b], "uk");
      });
    };

    state.filters.brand = populateSelectFromMap(els.filterBrand, brandMap, sortUk(brandMap), prevBrand);
    state.filters.body = populateSelectFromMap(els.filterBody, bodyMap, sortUk(bodyMap), prevBody);
    state.filters.fuel = populateSelectFromMap(els.filterFuel, fuelMap, sortUk(fuelMap), prevFuel);

    if (els.filterStatus) {
      var canonicalStatusKeys = CANONICAL_STATUSES.map(function (st) {
        return st.toLowerCase();
      });
      var extraStatusKeys = Object.keys(statusMap)
        .filter(function (k) {
          return canonicalStatusKeys.indexOf(k) === -1;
        })
        .sort(function (a, b) {
          return statusMap[a].localeCompare(statusMap[b], "uk");
        });
      state.filters.status = populateSelectFromMap(
        els.filterStatus,
        statusMap,
        canonicalStatusKeys.concat(extraStatusKeys),
        prevStatus
      );
    } else {
      state.filters.status = "all";
    }

    syncFilterBounds();
  }

  function computeCatalogBounds() {
    var pageCars = getCarsForPage();
    var fallbackMaxYear = Math.max(2026, new Date().getFullYear() + 1);
    if (!pageCars || pageCars.length === 0) {
      return { minYear: 2010, maxYear: fallbackMaxYear, minPrice: 0, maxPrice: 50000 };
    }
    var minY = Infinity;
    var maxY = -Infinity;
    var minP = Infinity;
    var maxP = -Infinity;

    pageCars.forEach(function (car) {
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

  function updateSingleDualRange(minInput, maxInput, fillEl, fromNumEl, toNumEl, minVal, maxVal, minBound, maxBound) {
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

  function updateDualRangeUI() {
    var b = state.bounds;
    var f = state.filters;
    updateSingleDualRange(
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
    updateSingleDualRange(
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

  function syncFilterBounds() {
    var b = computeCatalogBounds();
    state.bounds = b;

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

    if (!state.filters.yearTouched) {
      state.filters.yearMin = b.minYear;
      state.filters.yearMax = b.maxYear;
    } else {
      state.filters.yearMin = Math.max(b.minYear, Math.min(b.maxYear, state.filters.yearMin));
      state.filters.yearMax = Math.max(state.filters.yearMin, Math.min(b.maxYear, state.filters.yearMax));
    }

    if (!state.filters.priceTouched) {
      state.filters.priceMin = b.minPrice;
      state.filters.priceMax = b.maxPrice;
    } else {
      state.filters.priceMin = Math.max(b.minPrice, Math.min(b.maxPrice, state.filters.priceMin));
      state.filters.priceMax = Math.max(state.filters.priceMin, Math.min(b.maxPrice, state.filters.priceMax));
    }

    updateDualRangeUI();
  }

  function initCalculatorSelects() {
    if (!hasCalcDom()) return;
    // 1. Роки випуску: плейсхолдер + 2027 .. 2010 + 2009 і старше
    els.calcYear.innerHTML = "";
    var yearPlaceholder = document.createElement("option");
    yearPlaceholder.value = "";
    yearPlaceholder.textContent = "Рік випуску";
    yearPlaceholder.selected = true;
    els.calcYear.appendChild(yearPlaceholder);

    var maxCalcYear = Math.max(2027, new Date().getFullYear() + 1);
    for (var y = maxCalcYear; y >= 2010; y--) {
      var yearOpt = document.createElement("option");
      yearOpt.value = String(y);
      yearOpt.textContent = String(y);
      els.calcYear.appendChild(yearOpt);
    }
    var oldOpt = document.createElement("option");
    oldOpt.value = "2009";
    oldOpt.textContent = "2009 і старше";
    els.calcYear.appendChild(oldOpt);
    els.calcYear.value = "";

    // 2. Об'єм двигуна (плейсхолдер + 0.1 .. 10.0)
    els.calcEngineLiters.innerHTML = "";
    var engPlaceholder = document.createElement("option");
    engPlaceholder.value = "";
    engPlaceholder.textContent = "Об'єм двигуна (л)";
    engPlaceholder.selected = true;
    els.calcEngineLiters.appendChild(engPlaceholder);

    for (var tenths = 1; tenths <= 100; tenths++) {
      var liters = tenths / 10;
      var label = Number.isInteger(liters) ? String(liters) : liters.toFixed(1);
      var engOpt = document.createElement("option");
      engOpt.value = label;
      engOpt.textContent = label + " л";
      els.calcEngineLiters.appendChild(engOpt);
    }
    els.calcEngineLiters.value = "";

    // 3. Локація доставки — спочатку не обрана
    clearLocationSelection(true);
    renderLocationList("");
  }

  function renderLocationList(query) {
    if (!els.locationList) return;
    var q = String(query || "").trim().toLowerCase();
    var currentId = els.calcLocation.value;
    els.locationList.innerHTML = "";

    var filtered = locations.filter(function (loc) {
      if (!q) return true;
      var haystack = [loc.name, loc.portKlaipeda || "", loc.portOdessa || ""].join(" ").toLowerCase();
      return haystack.indexOf(q) !== -1;
    });

    if (filtered.length === 0) {
      var empty = document.createElement("li");
      empty.className = "la-combo-empty";
      empty.textContent = "Нічого не знайдено. Оберіть «Інший майданчик».";
      els.locationList.appendChild(empty);
      return;
    }

    filtered.forEach(function (loc) {
      var li = document.createElement("li");
      li.className = "la-combo-item" + (loc.id === currentId ? " is-selected" : "");
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", String(loc.id === currentId));
      li.setAttribute("data-loc-id", loc.id);

      var main = document.createElement("div");
      main.className = "la-combo-item__main";

      var nameEl = document.createElement("span");
      nameEl.className = "la-combo-item__name";
      nameEl.textContent = loc.name;

      var portEl = document.createElement("span");
      portEl.className = "la-combo-item__port";
      portEl.textContent = loc.isCustom
        ? "Власний тариф і порт"
        : "Порт: " + loc.portKlaipeda + (loc.odessaSupported ? " · Одеса OK" : "");

      main.appendChild(nameEl);
      main.appendChild(portEl);

      var priceEl = document.createElement("span");
      priceEl.className = "la-combo-item__price";
      priceEl.textContent = loc.isCustom ? "Вручну" : loc.deliveryUsd + "$";

      li.appendChild(main);
      li.appendChild(priceEl);

      li.addEventListener("click", function () {
        selectLocation(loc, false);
      });

      els.locationList.appendChild(li);
    });
  }

  function clearLocationSelection(silent) {
    els.calcLocation.value = "";
    if (els.locationTriggerText) {
      els.locationTriggerText.textContent = "Оберіть майданчик";
    }
    if (els.locationTrigger) {
      els.locationTrigger.classList.add("is-placeholder");
    }
    closeLocationPopover();
    if (!silent) {
      renderLocationList("");
      updateCalculator();
    }
  }

  function selectLocation(loc, silent) {
    if (!loc) return;
    els.calcLocation.value = loc.id;
    if (els.locationTriggerText) {
      els.locationTriggerText.textContent = loc.name;
    }
    if (els.locationTrigger) {
      els.locationTrigger.classList.remove("is-placeholder");
    }
    closeLocationPopover();
    if (!silent) {
      renderLocationList(els.locationSearch ? els.locationSearch.value : "");
      updateCalculator();
    }
  }

  function closeAllDropdowns(exceptPopover) {
    if (els.headerPhonePopover && els.headerPhonePopover !== exceptPopover) {
      closeHeaderPhonePopover();
    }
    if (els.locationPopover && els.locationPopover !== exceptPopover) {
      els.locationPopover.hidden = true;
      if (els.locationTrigger) els.locationTrigger.setAttribute("aria-expanded", "false");
      if (els.locationCombobox) els.locationCombobox.classList.remove("is-dropdown-open");
    }
    customSelects.forEach(function (cs) {
      if (cs.popover === exceptPopover) return;
      cs.popover.hidden = true;
      cs.trigger.setAttribute("aria-expanded", "false");
      if (cs.container) cs.container.classList.remove("is-dropdown-open");
    });
  }

  function createDropdownArrowSvg() {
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

  function renderCustomSelectOptions(cs, query) {
    var q = String(query || "").trim().toLowerCase();
    var currentVal = cs.select.value;
    var opts = Array.prototype.slice.call(cs.select.options || cs.select.children || []);
    cs.list.innerHTML = "";

    var matched = opts.filter(function (opt) {
      if (!cs.isFilter && opt.value === "") return false;
      if (!q) return true;
      return String(opt.textContent || "").toLowerCase().indexOf(q) !== -1;
    });

    if (matched.length === 0) {
      var empty = document.createElement("li");
      empty.className = "la-combo-empty";
      empty.textContent = "Нічого не знайдено";
      cs.list.appendChild(empty);
      return;
    }

    matched.forEach(function (opt) {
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
        syncCustomSelect(cs);
        cs.select.dispatchEvent(new Event("change", { bubbles: true }));
      });

      cs.list.appendChild(li);
    });
  }

  function syncCustomSelect(cs) {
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
    var isDisabled = Boolean(cs.select.disabled);
    cs.trigger.disabled = isDisabled;
    cs.trigger.classList.toggle("is-disabled", isDisabled);
    cs.trigger.classList.toggle("is-placeholder", !cs.isFilter && cs.select.value === "");
    renderCustomSelectOptions(cs, cs.searchInput ? cs.searchInput.value : "");
  }

  function syncAllCustomSelects() {
    customSelects.forEach(syncCustomSelect);
  }

  function enhanceCustomSelect(selectEl, opts) {
    if (!selectEl || selectEl._customEnhanced || !selectEl.parentNode) return;
    if (typeof document.createElementNS !== "function") return;
    var options = opts || {};

    var container =
      selectEl.closest(".la-row-box") ||
      selectEl.closest(".la-field") ||
      selectEl.closest(".filter-slot") ||
      selectEl.closest(".la-custom-usa__field") ||
      selectEl.parentNode;

    var labelEl =
      container && typeof container.querySelector === "function"
        ? container.querySelector(".filter-slot__label, .la-field__label, .la-row-box__caption")
        : null;
    var labelText = labelEl ? String(labelEl.textContent || "").trim() : "";

    selectEl._customEnhanced = true;
    selectEl.classList.add("la-native-select-hidden");
    selectEl.tabIndex = -1;
    selectEl.setAttribute("aria-hidden", "true");

    var listId = (selectEl.id || "la-combo-" + (customSelects.length + 1)) + "-listbox";

    var trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className =
      "la-combo-trigger" + (options.isFilter ? " la-combo-trigger--filter" : "");
    trigger.setAttribute("aria-haspopup", "listbox");
    trigger.setAttribute("aria-expanded", "false");
    trigger.setAttribute("aria-controls", listId);

    var triggerText = document.createElement("span");
    triggerText.className = "la-combo-trigger__text";
    trigger.appendChild(triggerText);
    trigger.appendChild(createDropdownArrowSvg());

    selectEl.parentNode.insertBefore(trigger, selectEl.nextSibling);

    var popover = document.createElement("div");
    popover.className = "la-combo-popover";
    popover.hidden = true;

    var searchInput = null;
    if (options.searchable) {
      var searchWrap = document.createElement("div");
      searchWrap.className = "la-combo-search-wrap";
      searchInput = document.createElement("input");
      searchInput.type = "search";
      searchInput.className = "la-combo-search";
      searchInput.placeholder = options.searchPlaceholder || "Пошук...";
      searchInput.setAttribute(
        "aria-label",
        labelText ? "Пошук: " + labelText : options.searchPlaceholder || "Пошук"
      );
      searchInput.autocomplete = "off";
      searchWrap.appendChild(searchInput);
      popover.appendChild(searchWrap);
    }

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
      searchInput: searchInput,
      list: list,
      labelText: labelText,
      isFilter: Boolean(options.isFilter)
    };
    customSelects.push(cs);

    function focusOptionAt(targetIndex) {
      var items = Array.prototype.slice.call(list.querySelectorAll(".la-combo-item"));
      if (items.length === 0) return;
      var clampedIdx = Math.max(0, Math.min(items.length - 1, targetIndex));
      items[clampedIdx].focus();
    }

    function openPopover(focusKeyboardOption) {
      if (cs.select.disabled) return;
      closeAllDropdowns(popover);
      popover.hidden = false;
      trigger.setAttribute("aria-expanded", "true");
      container.classList.add("is-dropdown-open");
      if (searchInput) {
        searchInput.value = "";
        renderCustomSelectOptions(cs, "");
        searchInput.focus();
      } else {
        renderCustomSelectOptions(cs, "");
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
        if (curIdx <= 0 && searchInput) {
          searchInput.focus();
        } else {
          focusOptionAt(curIdx <= 0 ? 0 : curIdx - 1);
        }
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

    // Клік по <label class="filter-slot"> або <label for="..."> відкриває наш кастомний список
    if (container && container.tagName === "LABEL") {
      container.addEventListener("click", function (e) {
        if (popover.contains(e.target) || trigger.contains(e.target)) return;
        e.preventDefault();
        if (popover.hidden) openPopover();
        else closePopover();
      });
    } else if (selectEl.id && typeof container.querySelector === "function") {
      var linkedLabel = container.querySelector('label[for="' + selectEl.id + '"]');
      if (linkedLabel) {
        linkedLabel.addEventListener("click", function (e) {
          e.preventDefault();
          e.stopPropagation();
          if (popover.hidden) openPopover();
          else closePopover();
        });
      }
    }

    if (searchInput) {
      searchInput.addEventListener("click", function (e) {
        e.stopPropagation();
      });
      searchInput.addEventListener("input", function (e) {
        e.stopPropagation();
        renderCustomSelectOptions(cs, e.target.value);
      });
      searchInput.addEventListener("keydown", function (e) {
        if (e.key === "Enter") {
          e.preventDefault();
          var first = list.querySelector(".la-combo-item");
          if (first) first.click();
        }
      });
    }

    selectEl.addEventListener("change", function () {
      syncCustomSelect(cs);
    });

    syncCustomSelect(cs);
  }

  function initCustomSelects() {
    enhanceCustomSelect(els.filterBrand, { isFilter: true });
    enhanceCustomSelect(els.filterBody, { isFilter: true });
    enhanceCustomSelect(els.filterFuel, { isFilter: true });
    enhanceCustomSelect(els.filterStatus, { isFilter: true });
    enhanceCustomSelect(els.filterSort, { isFilter: true });

    enhanceCustomSelect(els.calcArrivalPort);
    enhanceCustomSelect(els.calcVehicleType);
    enhanceCustomSelect(els.calcFuelType);
    enhanceCustomSelect(els.calcYear, { searchable: true, searchPlaceholder: "Введіть рік..." });
    enhanceCustomSelect(els.calcEngineLiters, { searchable: true, searchPlaceholder: "Наприклад: 2 або 3.5..." });
    enhanceCustomSelect(els.calcAuction);
    enhanceCustomSelect(els.calcCustomPort);
    enhanceCustomSelect(els.calcDocs);
  }

  function openLocationPopover() {
    if (!els.locationPopover || !els.locationTrigger) return;
    closeAllDropdowns(els.locationPopover);
    els.locationPopover.hidden = false;
    els.locationTrigger.setAttribute("aria-expanded", "true");
    if (els.locationCombobox) els.locationCombobox.classList.add("is-dropdown-open");
    if (els.locationSearch) {
      els.locationSearch.value = "";
      renderLocationList("");
      els.locationSearch.focus();
    }
  }

  function closeLocationPopover() {
    if (!els.locationPopover || !els.locationTrigger || els.locationPopover.hidden) return;
    els.locationPopover.hidden = true;
    els.locationTrigger.setAttribute("aria-expanded", "false");
    if (els.locationCombobox) els.locationCombobox.classList.remove("is-dropdown-open");
  }

  function getFilteredCars() {
    var f = state.filters;
    var brandFilter = String(f.brand || "all").trim().toLowerCase();
    var bodyFilter = String(f.body || "all").trim().toLowerCase();
    var fuelFilter = String(f.fuel || "all").trim().toLowerCase();
    var statusFilter = els.filterStatus ? String(f.status || "all").trim().toLowerCase() : "all";
    var list = getCarsForPage().filter(function (car) {
      if (brandFilter !== "all" && String(car.brand || "").trim().toLowerCase() !== brandFilter) return false;
      if (bodyFilter !== "all" && getCarBodyLabel(car).toLowerCase() !== bodyFilter) return false;
      if (fuelFilter !== "all" && String(car.fuel || "").trim().toLowerCase() !== fuelFilter) return false;
      if (statusFilter !== "all" && getCarStatusLabel(car).toLowerCase() !== statusFilter) return false;
      if ((f.yearTouched || f.yearMin > state.bounds.minYear) && car.year < f.yearMin) return false;
      if ((f.yearTouched || f.yearMax < state.bounds.maxYear) && car.year > f.yearMax) return false;
      if ((f.priceTouched || f.priceMin > state.bounds.minPrice) && car.priceUsd < f.priceMin) return false;
      if ((f.priceTouched || f.priceMax < state.bounds.maxPrice) && car.priceUsd > f.priceMax) return false;
      return true;
    });

    if (f.sort === "price-asc") {
      list.sort(function (a, b) { return a.priceUsd - b.priceUsd; });
    } else if (f.sort === "price-desc") {
      list.sort(function (a, b) { return b.priceUsd - a.priceUsd; });
    } else if (f.sort === "year-desc") {
      list.sort(function (a, b) { return b.year - a.year; });
    } else if (f.sort === "mileage-asc") {
      list.sort(function (a, b) { return a.mileageThousandKm - b.mileageThousandKm; });
    }

    return list;
  }

  function getStatusModifier(status) {
    var normalized = String(status || "").trim().toLowerCase();
    if (normalized === "бронь" || normalized === "заброньовано") return "reserved";
    if (normalized === "продано") return "sold";
    if (normalized === "в дорозі") return "transit";
    return "";
  }

  function extractYouTubeId(src) {
    if (window.LubeAvtoStore && typeof window.LubeAvtoStore.extractYouTubeId === "function") {
      return window.LubeAvtoStore.extractYouTubeId(src);
    }
    var match = String(src || "").match(
      /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/i
    );
    return match ? match[1] : null;
  }

  function isVideoUrl(src) {
    if (window.LubeAvtoStore && typeof window.LubeAvtoStore.isVideoUrl === "function") {
      return window.LubeAvtoStore.isVideoUrl(src);
    }
    var str = String(src || "").trim();
    if (!str) return false;
    if (/^data:video\//i.test(str) || extractYouTubeId(str) || /^blob:/i.test(str)) return true;
    return /\.(mp4|webm|mov|m4v|ogv|ogg)(?:[?#].*)?$/i.test(str);
  }

  function getYouTubeEmbedUrl(src) {
    var id = extractYouTubeId(src);
    return id ? "https://www.youtube.com/embed/" + id + "?rel=0" : null;
  }

  function getYouTubeThumbUrl(src) {
    var id = extractYouTubeId(src);
    return id ? "https://img.youtube.com/vi/" + id + "/hqdefault.jpg" : null;
  }

  function getCarImages(car) {
    var list = [];
    if (Array.isArray(car.images)) {
      car.images.forEach(function (src) {
        if (src && list.indexOf(src) === -1) list.push(src);
      });
    }
    if (Array.isArray(car.videos)) {
      car.videos.forEach(function (src) {
        if (src && list.indexOf(src) === -1) list.push(src);
      });
    }
    if (car.image && !isVideoUrl(car.image) && list.indexOf(car.image) === -1 && list.length === 0) {
      list.unshift(car.image);
    }
    if (list.length === 0) {
      list.push(car.image || "assets/img/hero.jpg");
    }
    return list;
  }

  function getCardCoverImage(car) {
    if (car.image && !isVideoUrl(car.image)) return car.image;
    var mediaList = getCarImages(car);
    for (var i = 0; i < mediaList.length; i++) {
      if (!isVideoUrl(mediaList[i])) return mediaList[i];
    }
    for (var j = 0; j < mediaList.length; j++) {
      var ytThumb = getYouTubeThumbUrl(mediaList[j]);
      if (ytThumb) return ytThumb;
    }
    return "assets/img/hero.jpg";
  }

  function createCarCard(car) {
    var hasDiscount = hasCarDiscount(car);
    var card = document.createElement("article");
    card.className = "car-card";
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute(
      "aria-label",
      car.title +
        ", " +
        car.year +
        " рік, " +
        (hasDiscount
          ? "було " + formatUsdShowcase(car.oldPriceUsd) + ", зараз " + formatUsdShowcase(car.priceUsd)
          : formatUsdShowcase(car.priceUsd))
    );

    var media = document.createElement("div");
    media.className = "car-card__media";

    var mediaList = getCarImages(car);
    var hasVideo = mediaList.some(isVideoUrl);

    var img = document.createElement("img");
    img.className = "car-card__img";
    img.src = getCardCoverImage(car);
    img.alt = car.title + " — " + car.year + " р.";
    img.loading = "lazy";
    img.onerror = function () {
      if (img._fallbackApplied) return;
      img._fallbackApplied = true;
      img.src = "assets/img/hero.jpg";
    };
    media.appendChild(img);

    if (car.status) {
      var badge = document.createElement("span");
      var statusMod = getStatusModifier(car.status);
      badge.className = "car-card__badge" + (statusMod ? " car-card__badge--" + statusMod : "");
      badge.textContent = car.status;
      media.appendChild(badge);
    }

    if (hasVideo) {
      var videoTag = document.createElement("span");
      videoTag.className = "car-card__video-tag";
      videoTag.textContent = "▶ Відео";
      media.appendChild(videoTag);
    }

    var body = document.createElement("div");
    body.className = "car-card__body";

    var title = document.createElement("h2");
    title.className = "car-card__title";
    title.textContent = car.title;

    var specs = document.createElement("div");
    specs.className = "car-card__specs";

    var yearLine = document.createElement("div");
    yearLine.textContent = "Рік - " + car.year;

    var mileageLine = document.createElement("div");
    mileageLine.textContent = "Пробіг - " + car.mileageText;

    specs.appendChild(yearLine);
    specs.appendChild(mileageLine);

    var tags = document.createElement("div");
    tags.className = "car-card__tags";
    [car.fuel, car.engineLabel, car.transmission].forEach(function (label) {
      if (!label) return;
      var chip = document.createElement("span");
      chip.className = "car-tag";
      chip.textContent = label;
      tags.appendChild(chip);
    });

    var footer = document.createElement("div");
    footer.className = "car-card__footer";

    var more = document.createElement("span");
    more.className = "car-card__more";
    more.textContent = "Детальніше →";

    var priceGroup = document.createElement("div");
    priceGroup.className = "car-card__price-group";

    if (hasDiscount) {
      var oldPrice = document.createElement("span");
      oldPrice.className = "car-card__old-price";
      oldPrice.textContent = formatUsdShowcase(car.oldPriceUsd);
      priceGroup.appendChild(oldPrice);
    }

    var price = document.createElement("div");
    price.className = "car-card__price";
    price.textContent = formatUsdShowcase(car.priceUsd);
    priceGroup.appendChild(price);

    footer.appendChild(more);
    footer.appendChild(priceGroup);

    body.appendChild(title);
    body.appendChild(specs);
    body.appendChild(tags);
    body.appendChild(footer);

    card.appendChild(media);
    card.appendChild(body);

    function openHandler() {
      openCarModal(car);
    }

    card.addEventListener("click", openHandler);
    card.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openHandler();
      }
    });

    return card;
  }

  function updateFilterHighlight() {
    var b = state.bounds;
    var f = state.filters;
    var yearActive = f.yearMin > b.minYear || f.yearMax < b.maxYear;
    var priceActive = f.priceMin > b.minPrice || f.priceMax < b.maxPrice;

    var controls = [
      { slot: els.filterBrand ? els.filterBrand.closest(".filter-slot") : null, active: f.brand !== "all" },
      { slot: els.filterBody ? els.filterBody.closest(".filter-slot") : null, active: f.body !== "all" },
      { slot: els.filterFuel ? els.filterFuel.closest(".filter-slot") : null, active: f.fuel !== "all" },
      { slot: els.filterStatus ? els.filterStatus.closest(".filter-slot") : null, active: Boolean(els.filterStatus && f.status !== "all") },
      { slot: els.filterYearSlot, active: yearActive },
      { slot: els.filterPriceSlot, active: priceActive },
      { slot: els.filterSort ? els.filterSort.closest(".filter-slot") : null, active: f.sort !== "default" }
    ];

    var anyActive = false;
    controls.forEach(function (item) {
      if (item.slot) item.slot.classList.toggle("is-filtered", item.active);
      if (item.active) anyActive = true;
    });

    if (els.resetFiltersBtn) {
      els.resetFiltersBtn.hidden = !anyActive;
    }
  }

  function renderCars() {
    if (!hasLotDom()) return;
    var pageName = getCurrentPageName();
    var pageCars = getCarsForPage(pageName);
    var list = getFilteredCars();
    els.carsGrid.innerHTML = "";

    list.forEach(function (car) {
      els.carsGrid.appendChild(createCarCard(car));
    });

    var hasResults = list.length > 0;
    els.carsGrid.hidden = !hasResults;
    if (els.carsEmpty) {
      els.carsEmpty.hidden = hasResults;
      var emptyTitleEl = els.carsEmpty.querySelector(".empty-state__title");
      var emptyTextEl = els.carsEmpty.querySelector(".empty-state__text");
      if (emptyTitleEl) {
        if (pageCars.length === 0) {
          emptyTitleEl.textContent =
            pageName === "transit"
              ? "Наразі немає авто в дорозі"
              : "Наразі немає авто в наявності";
        } else {
          emptyTitleEl.textContent =
            pageName === "transit"
              ? "Авто в дорозі за обраними параметрами не знайдено"
              : "За обраними параметрами авто не знайдено";
        }
      }
      if (emptyTextEl) {
        if (!emptyTextEl.dataset.defaultText) {
          emptyTextEl.dataset.defaultText = emptyTextEl.textContent;
        }
        if (pageCars.length === 0) {
          emptyTextEl.textContent =
            pageName === "transit"
              ? "Очікуємо нові надходження в дорозі. Перегляньте розмитнені авто в наявності або зателефонуйте нам для індивідуального підбору."
              : "Перегляньте авто в дорозі або зателефонуйте нам — допоможемо підібрати потрібний автомобіль.";
        } else {
          emptyTextEl.textContent = emptyTextEl.dataset.defaultText;
        }
      }
    }
    if (els.emptyResetBtn) {
      els.emptyResetBtn.hidden = pageCars.length === 0;
    }

    if (els.carsCount) {
      els.carsCount.textContent =
        pageName === "transit"
          ? "Показано " + list.length + " із " + pageCars.length + " авто в дорозі"
          : "Показано " + list.length + " із " + pageCars.length + " авто в наявності";
    }

    updateFilterHighlight();
  }

  function resetFilters() {
    if (!hasLotDom()) return;
    state.filters = {
      brand: "all",
      body: "all",
      fuel: "all",
      status: "all",
      yearMin: state.bounds.minYear,
      yearMax: state.bounds.maxYear,
      priceMin: state.bounds.minPrice,
      priceMax: state.bounds.maxPrice,
      yearTouched: false,
      priceTouched: false,
      sort: "default"
    };
    if (els.filterBrand) els.filterBrand.value = "all";
    if (els.filterBody) els.filterBody.value = "all";
    if (els.filterFuel) els.filterFuel.value = "all";
    if (els.filterStatus) els.filterStatus.value = "all";
    if (els.filterSort) els.filterSort.value = "default";
    updateDualRangeUI();
    syncAllCustomSelects();
    renderCars();
  }

  function stopModalMedia() {
    if (els.modalVideo) {
      if (typeof els.modalVideo.pause === "function") els.modalVideo.pause();
      if (typeof els.modalVideo.removeAttribute === "function") {
        els.modalVideo.removeAttribute("src");
        if (typeof els.modalVideo.load === "function") els.modalVideo.load();
      } else {
        els.modalVideo.src = "";
      }
      els.modalVideo.hidden = true;
    }
    if (els.modalIframe) {
      if (typeof els.modalIframe.removeAttribute === "function") {
        els.modalIframe.removeAttribute("src");
      } else {
        els.modalIframe.src = "";
      }
      els.modalIframe.hidden = true;
    }
  }

  function renderModalGallery() {
    var images = state.modalGallery;
    if (!images || images.length === 0) return;

    var idx = state.modalGalleryIndex;
    if (idx < 0) idx = images.length - 1;
    if (idx >= images.length) idx = 0;
    state.modalGalleryIndex = idx;

    var activeSrc = images[idx];
    var ytEmbed = getYouTubeEmbedUrl(activeSrc);
    var activeIsVideo = isVideoUrl(activeSrc);

    stopModalMedia();

    if (ytEmbed && els.modalIframe) {
      if (els.modalImg) els.modalImg.hidden = true;
      els.modalIframe.src = ytEmbed;
      els.modalIframe.hidden = false;
    } else if (activeIsVideo && els.modalVideo) {
      if (els.modalImg) els.modalImg.hidden = true;
      els.modalVideo.src = activeSrc;
      els.modalVideo.hidden = false;
    } else if (els.modalImg) {
      els.modalImg._fallbackApplied = false;
      els.modalImg.onerror = function () {
        if (els.modalImg._fallbackApplied) return;
        els.modalImg._fallbackApplied = true;
        els.modalImg.src = "assets/img/hero.jpg";
      };
      els.modalImg.src = activeSrc;
      els.modalImg.hidden = false;
    }

    var activeIsPhoto = !ytEmbed && !activeIsVideo;
    if (els.modalPhotoExpand) {
      els.modalPhotoExpand.hidden = !activeIsPhoto;
    }

    var hasMultiple = images.length > 1;
    if (els.modalGalleryPrev) els.modalGalleryPrev.hidden = !hasMultiple;
    if (els.modalGalleryNext) els.modalGalleryNext.hidden = !hasMultiple;

    if (els.modalGalleryThumbs) {
      els.modalGalleryThumbs.innerHTML = "";
      els.modalGalleryThumbs.hidden = !hasMultiple;

      if (hasMultiple) {
        var activeThumbBtn = null;
        images.forEach(function (src, thumbIdx) {
          var itemIsVideo = isVideoUrl(src);
          var ytThumb = itemIsVideo ? getYouTubeThumbUrl(src) : null;
          var btn = document.createElement("button");
          btn.type = "button";
          btn.className =
            "modal-thumb" +
            (itemIsVideo ? " modal-thumb--video" : "") +
            (thumbIdx === idx ? " is-active" : "");
          btn.setAttribute(
            "aria-label",
            (itemIsVideo ? "Відео " : "Фото ") + (thumbIdx + 1) + " з " + images.length
          );

          if (itemIsVideo && !ytThumb) {
            var thumbVid = document.createElement("video");
            thumbVid.src =
              src.indexOf("#") === -1 && src.indexOf("data:") !== 0 && src.indexOf("blob:") !== 0
                ? src + "#t=0.001"
                : src;
            thumbVid.muted = true;
            thumbVid.playsInline = true;
            thumbVid.preload = "metadata";
            btn.appendChild(thumbVid);
          } else {
            var thumbImg = document.createElement("img");
            thumbImg.src = ytThumb || src;
            thumbImg.alt = "";
            btn.appendChild(thumbImg);
          }

          if (itemIsVideo) {
            var playBadge = document.createElement("span");
            playBadge.className = "modal-thumb__play";
            playBadge.textContent = "▶";
            btn.appendChild(playBadge);
          }

          btn.addEventListener("click", function () {
            state.modalGalleryIndex = thumbIdx;
            renderModalGallery();
          });

          if (thumbIdx === idx) activeThumbBtn = btn;
          els.modalGalleryThumbs.appendChild(btn);
        });

        if (activeThumbBtn && typeof requestAnimationFrame === "function") {
          requestAnimationFrame(function () {
            if (!els.modalGalleryThumbs) return;
            var targetLeft =
              activeThumbBtn.offsetLeft -
              els.modalGalleryThumbs.clientWidth / 2 +
              activeThumbBtn.offsetWidth / 2;
            els.modalGalleryThumbs.scrollLeft = Math.max(0, targetLeft);
          });
        }
      }
    }
  }

  function stepModalGallery(delta) {
    if (!state.modalGallery || state.modalGallery.length <= 1) return;
    state.modalGalleryIndex += delta;
    renderModalGallery();
  }

  function getModalPhotoIndices() {
    var list = state.modalGallery || [];
    var indices = [];
    for (var i = 0; i < list.length; i++) {
      var src = list[i];
      if (!isVideoUrl(src) && !getYouTubeEmbedUrl(src)) {
        indices.push(i);
      }
    }
    return indices;
  }

  var LIGHTBOX_MIN_ZOOM = 1;
  var LIGHTBOX_MAX_ZOOM = 4;
  var LIGHTBOX_ZOOM_STEP = 0.5;
  var lbSuppressBackdropClick = false;

  function clampLightboxPan(panX, panY, scale) {
    if (!els.lightboxStage || !els.lightboxImg || scale <= LIGHTBOX_MIN_ZOOM + 0.001) {
      return { x: 0, y: 0 };
    }
    var stageRect = els.lightboxStage.getBoundingClientRect();
    var imgW = els.lightboxImg.offsetWidth || 0;
    var imgH = els.lightboxImg.offsetHeight || 0;
    if (!stageRect.width || !stageRect.height || !imgW || !imgH) {
      return { x: 0, y: 0 };
    }
    var maxX = Math.max(0, (imgW * scale - stageRect.width) / 2);
    var maxY = Math.max(0, (imgH * scale - stageRect.height) / 2);
    return {
      x: Math.max(-maxX, Math.min(maxX, panX)),
      y: Math.max(-maxY, Math.min(maxY, panY))
    };
  }

  function applyLightboxZoomTransform(animate) {
    var scale = state.lightboxZoom;
    var isZoomed = scale > LIGHTBOX_MIN_ZOOM + 0.01;
    if (els.lightboxImg) {
      els.lightboxImg.classList.toggle("is-zoomed", isZoomed);
      els.lightboxImg.classList.toggle("is-panning", !animate);
      els.lightboxImg.style.transform = isZoomed
        ? "translate3d(" + state.lightboxPanX.toFixed(2) + "px, " + state.lightboxPanY.toFixed(2) + "px, 0) scale(" + scale.toFixed(4) + ")"
        : "";
    }
    if (els.lightboxZoomReset) {
      els.lightboxZoomReset.textContent = Math.round(scale * 100) + "%";
      els.lightboxZoomReset.classList.toggle("is-active", isZoomed);
    }
    if (els.lightboxZoomOut) {
      els.lightboxZoomOut.disabled = scale <= LIGHTBOX_MIN_ZOOM + 0.001;
    }
    if (els.lightboxZoomIn) {
      els.lightboxZoomIn.disabled = scale >= LIGHTBOX_MAX_ZOOM - 0.001;
    }
  }

  function setLightboxZoom(targetScale, opts) {
    var options = opts || {};
    var prevScale = state.lightboxZoom || 1;
    var clamped = Math.max(LIGHTBOX_MIN_ZOOM, Math.min(LIGHTBOX_MAX_ZOOM, Number(targetScale) || 1));
    if (clamped < LIGHTBOX_MIN_ZOOM + 0.04) clamped = LIGHTBOX_MIN_ZOOM;

    var nextX = 0;
    var nextY = 0;
    if (clamped > LIGHTBOX_MIN_ZOOM + 0.001) {
      if (options.clientX != null && options.clientY != null && els.lightboxStage) {
        var stageRect = els.lightboxStage.getBoundingClientRect();
        var cx = options.clientX - (stageRect.left + stageRect.width / 2);
        var cy = options.clientY - (stageRect.top + stageRect.height / 2);
        var ratio = clamped / prevScale;
        nextX = cx - (cx - state.lightboxPanX) * ratio;
        nextY = cy - (cy - state.lightboxPanY) * ratio;
      } else {
        var scaleRatio = clamped / prevScale;
        nextX = state.lightboxPanX * scaleRatio;
        nextY = state.lightboxPanY * scaleRatio;
      }
    }

    var bounded = clampLightboxPan(nextX, nextY, clamped);
    state.lightboxZoom = clamped;
    state.lightboxPanX = bounded.x;
    state.lightboxPanY = bounded.y;
    applyLightboxZoomTransform(options.animate !== false);
  }

  function resetLightboxZoom(animate) {
    state.lightboxZoom = LIGHTBOX_MIN_ZOOM;
    state.lightboxPanX = 0;
    state.lightboxPanY = 0;
    applyLightboxZoomTransform(animate !== false);
  }

  function toggleLightboxZoomAt(clientX, clientY) {
    if (state.lightboxZoom > LIGHTBOX_MIN_ZOOM + 0.05) {
      resetLightboxZoom(true);
    } else {
      setLightboxZoom(2, { clientX: clientX, clientY: clientY, animate: true });
    }
  }

  function renderPhotoLightbox() {
    if (!els.lightbox || els.lightbox.hidden || !els.lightboxImg) return;
    var photoIndices = getModalPhotoIndices();
    if (photoIndices.length === 0) {
      closePhotoLightbox();
      return;
    }
    var pos = photoIndices.indexOf(state.modalGalleryIndex);
    if (pos < 0) pos = 0;
    var activeIdx = photoIndices[pos];
    var src = state.modalGallery[activeIdx];
    var carTitle = els.modalTitle ? String(els.modalTitle.textContent || "").trim() : "";

    resetLightboxZoom(false);
    els.lightboxImg._fallbackApplied = false;
    els.lightboxImg.onerror = function () {
      if (els.lightboxImg._fallbackApplied) return;
      els.lightboxImg._fallbackApplied = true;
      els.lightboxImg.src = "assets/img/hero.jpg";
    };
    els.lightboxImg.src = src;
    els.lightboxImg.alt = carTitle ? carTitle + " — фото " + (pos + 1) : "Фото авто " + (pos + 1);

    if (els.lightboxCounter) {
      els.lightboxCounter.textContent = (carTitle ? carTitle + " · " : "") + (pos + 1) + " / " + photoIndices.length;
    }
    var hasMultiple = photoIndices.length > 1;
    if (els.lightboxPrev) els.lightboxPrev.hidden = !hasMultiple;
    if (els.lightboxNext) els.lightboxNext.hidden = !hasMultiple;
  }

  function openPhotoLightbox() {
    if (!els.lightbox || !els.modalImg || els.modalImg.hidden) return;
    var photoIndices = getModalPhotoIndices();
    if (photoIndices.length === 0) return;
    if (photoIndices.indexOf(state.modalGalleryIndex) < 0) {
      state.modalGalleryIndex = photoIndices[0];
    }
    state.lightboxReturnFocusEl = document.activeElement;
    els.lightbox.hidden = false;
    renderPhotoLightbox();
    if (els.lightboxClose) els.lightboxClose.focus({ preventScroll: true });
  }

  function closePhotoLightbox() {
    if (!els.lightbox || els.lightbox.hidden) return;
    els.lightbox.hidden = true;
    lbSuppressBackdropClick = false;
    resetLightboxZoom(false);
    if (els.lightboxImg) {
      els.lightboxImg.removeAttribute("src");
    }
    var target = state.lightboxReturnFocusEl;
    state.lightboxReturnFocusEl = null;
    if (els.modal && !els.modal.hidden) {
      if (target && typeof target.focus === "function" && !target.hidden) {
        target.focus({ preventScroll: true });
      } else if (els.modalPhotoExpand && !els.modalPhotoExpand.hidden) {
        els.modalPhotoExpand.focus({ preventScroll: true });
      } else if (els.modalClose) {
        els.modalClose.focus({ preventScroll: true });
      }
    }
  }

  function stepPhotoLightbox(delta) {
    var photoIndices = getModalPhotoIndices();
    if (photoIndices.length <= 1) return;
    var pos = photoIndices.indexOf(state.modalGalleryIndex);
    if (pos < 0) pos = 0;
    var nextPos = (pos + delta + photoIndices.length) % photoIndices.length;
    state.modalGalleryIndex = photoIndices[nextPos];
    renderModalGallery();
    renderPhotoLightbox();
  }

  var ANALYTICS_VISITOR_KEY = "lubeavto_visitor_id_v1";
  var ANALYTICS_SESSION_KEY = "lubeavto_session_v1";
  var ANALYTICS_SESSION_SOURCE_KEY = "lubeavto_session_src_v1";
  var ANALYTICS_SESSION_TTL_MS = 30 * 60 * 1000;
  var analyticsRecentSent = {};
  var memoryVisitorId = "";
  var memorySessionState = null;
  var memorySessionSourceSent = {};

  function isLikelyBot() {
    try {
      if (navigator.webdriver) return true;
      var ua = String(navigator.userAgent || "").toLowerCase();
      if (!ua) return true;
      return /bot|crawl|spider|slurp|mediapartners|lighthouse|headless|prerender|facebookexternalhit|telegrambot|whatsapp(?:bot|preview)|bingpreview|yandex|baidu|duckduckbot|semrush|ahrefs|mj12bot/i.test(
        ua
      );
    } catch (e) {
      return false;
    }
  }

  function makeAnalyticsToken(prefix) {
    var rand = Math.random().toString(36).slice(2, 10);
    var ts = Date.now().toString(36);
    var raw = (prefix || "a") + "_" + ts + "_" + rand;
    return raw.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 64);
  }

  function getAnalyticsVisitorId() {
    try {
      if (typeof localStorage !== "undefined") {
        var existing = localStorage.getItem(ANALYTICS_VISITOR_KEY);
        if (existing && /^[A-Za-z0-9_-]{6,80}$/.test(existing)) return existing;
        var next = makeAnalyticsToken("v");
        localStorage.setItem(ANALYTICS_VISITOR_KEY, next);
        return next;
      }
    } catch (e) {}
    if (!memoryVisitorId) memoryVisitorId = makeAnalyticsToken("v");
    return memoryVisitorId;
  }

  function getAnalyticsSessionId() {
    var nowMs = Date.now();
    try {
      if (typeof localStorage !== "undefined") {
        var raw = localStorage.getItem(ANALYTICS_SESSION_KEY);
        if (raw) {
          var parsed = JSON.parse(raw);
          if (
            parsed &&
            typeof parsed.id === "string" &&
            /^[A-Za-z0-9_-]{6,80}$/.test(parsed.id) &&
            typeof parsed.lastTs === "number" &&
            nowMs - parsed.lastTs <= ANALYTICS_SESSION_TTL_MS
          ) {
            localStorage.setItem(ANALYTICS_SESSION_KEY, JSON.stringify({ id: parsed.id, lastTs: nowMs }));
            return parsed.id;
          }
        }
        var freshId = makeAnalyticsToken("s");
        localStorage.setItem(ANALYTICS_SESSION_KEY, JSON.stringify({ id: freshId, lastTs: nowMs }));
        return freshId;
      }
    } catch (e) {}
    if (memorySessionState && nowMs - memorySessionState.lastTs <= ANALYTICS_SESSION_TTL_MS) {
      memorySessionState.lastTs = nowMs;
      return memorySessionState.id;
    }
    memorySessionState = { id: makeAnalyticsToken("s"), lastTs: nowMs };
    return memorySessionState.id;
  }

  function getAnalyticsDeviceType() {
    var w = window.innerWidth || document.documentElement.clientWidth || 1200;
    var ua = String((navigator && navigator.userAgent) || "").toLowerCase();
    if (/ipad|tablet|playbook|silk/i.test(ua) || (w > 640 && w <= 1024 && /android/i.test(ua))) {
      return "tablet";
    }
    if (w <= 768 || /iphone|ipod|android.*mobile|windows phone|mobile/i.test(ua)) {
      return "mobile";
    }
    return "desktop";
  }

  function normalizeAnalyticsSourceHost() {
    try {
      var ref = String(document.referrer || "").trim();
      if (!ref) return "";
      var url = new URL(ref);
      var host = String(url.hostname || "").toLowerCase().replace(/^www\./, "");
      var curHost = String(window.location.hostname || "").toLowerCase().replace(/^www\./, "");
      if (!host || host === curHost || host === "lubeavtomostyska.com.ua" || host === "avovkus.github.io") {
        return "";
      }
      if (/^google\./.test(host) || /\.google\./.test(host)) return "Google";
      if (host.indexOf("instagram.com") !== -1) return "Instagram";
      if (host.indexOf("facebook.com") !== -1 || host === "fb.com" || host === "fb.me") return "Facebook";
      if (host === "t.me" || host.indexOf("telegram") !== -1) return "Telegram";
      if (host.indexOf("tiktok.com") !== -1) return "TikTok";
      if (host.indexOf("youtube.com") !== -1 || host === "youtu.be") return "YouTube";
      if (host.indexOf("bing.com") !== -1) return "Bing";
      return host.slice(0, 60);
    } catch (e) {
      return "";
    }
  }

  function trackAnalytics(opts) {
    if (isLikelyBot()) return;
    if (!window.LubeAvtoStore || typeof window.LubeAvtoStore.trackSiteEvent !== "function") return;
    var o = opts || {};
    var eventType = String(o.eventType || "");
    var page = getCurrentPageName() || "lot";
    var carId = String(o.carId || "");
    var carTitle = String(o.carTitle || "");
    var contactChannel = String(o.contactChannel || "");
    var dedupeKey = [eventType, page, carId, contactChannel].join("|");
    var nowMs = Date.now();
    if (analyticsRecentSent[dedupeKey] && nowMs - analyticsRecentSent[dedupeKey] < 15000) {
      return;
    }
    analyticsRecentSent[dedupeKey] = nowMs;

    var visitorId = getAnalyticsVisitorId();
    var sessionId = getAnalyticsSessionId();
    var sourceHost = "";
    if (eventType === "page_view") {
      var alreadyAttributed = Boolean(memorySessionSourceSent[sessionId]);
      try {
        if (typeof sessionStorage !== "undefined") {
          if (sessionStorage.getItem(ANALYTICS_SESSION_SOURCE_KEY) === sessionId) {
            alreadyAttributed = true;
          } else {
            sessionStorage.setItem(ANALYTICS_SESSION_SOURCE_KEY, sessionId);
          }
        }
      } catch (e) {}
      memorySessionSourceSent[sessionId] = true;
      sourceHost = alreadyAttributed ? "" : normalizeAnalyticsSourceHost();
    }

    window.LubeAvtoStore.trackSiteEvent({
      eventType: eventType,
      page: page,
      carId: carId,
      carTitle: carTitle,
      contactChannel: contactChannel,
      visitorId: visitorId,
      sessionId: sessionId,
      deviceType: getAnalyticsDeviceType(),
      sourceHost: sourceHost
    });
  }

  function openCarModal(car) {
    state.lastFocusedEl = document.activeElement;
    state.activeModalCar = car ? { id: car.id, title: car.title + (car.year ? " (" + car.year + ")" : "") } : null;
    var rateUah = (config.rates && config.rates.usdToUah) || 41.5;

    state.modalGallery = getCarImages(car);
    state.modalGalleryIndex = 0;
    els.modalImg.alt = car.title;
    renderModalGallery();

    var statusText = car.status || "В наявності";
    var modalStatusMod = getStatusModifier(statusText);
    els.modalStatus.className = "modal-badge" + (modalStatusMod ? " modal-badge--" + modalStatusMod : "");
    els.modalStatus.textContent = statusText;
    els.modalTitle.textContent = car.title;
    var modalDiscount = hasCarDiscount(car);
    if (els.modalOldPrice) {
      els.modalOldPrice.textContent = modalDiscount ? formatUsdShowcase(car.oldPriceUsd) : "";
      els.modalOldPrice.hidden = !modalDiscount;
    }
    els.modalPriceUsd.textContent = formatUsdShowcase(car.priceUsd);
    els.modalPriceUah.textContent = formatUah(car.priceUsd * rateUah);
    if (els.modalDiscountBadge) {
      els.modalDiscountBadge.textContent = modalDiscount
        ? "Знижка -" + formatUsdShowcase(Number(car.oldPriceUsd) - Number(car.priceUsd))
        : "";
      els.modalDiscountBadge.hidden = !modalDiscount;
    }
    var descText = String(car.description || "").trim();
    els.modalDesc.textContent = descText;
    els.modalDesc.hidden = !descText;

    var specRows = [
      { label: "Рік випуску", value: String(car.year) },
      { label: "Пробіг", value: car.mileageText },
      { label: "Двигун", value: car.engineLabel || (car.engineCc ? car.engineCc + " см³" : "") },
      { label: "Паливо", value: car.fuel },
      { label: "Коробка", value: car.transmission },
      { label: "Привід", value: car.drive },
      { label: "Кузов", value: car.bodyType },
      { label: "Колір", value: car.color }
    ];

    els.modalSpecs.innerHTML = "";
    specRows.forEach(function (row) {
      if (!row.value) return;
      var wrap = document.createElement("div");
      wrap.className = "modal-specs__item";
      var dt = document.createElement("dt");
      dt.textContent = row.label;
      var dd = document.createElement("dd");
      dd.textContent = row.value;
      wrap.appendChild(dt);
      wrap.appendChild(dd);
      els.modalSpecs.appendChild(wrap);
    });

    var baseTg = sanitizeHref(config.telegramUrl, ["https", "http"], "https://t.me/+380677002300");
    var message =
      "Доброго дня! Цікавить " +
      car.title +
      " (" +
      car.year +
      " р., " +
      formatUsdShowcase(car.priceUsd) +
      ") на майданчику у Мостиськах.";
    els.modalTg.href = appendQueryParam(baseTg, "text", message);

    els.modal.hidden = false;
    if (els.modalBody) els.modalBody.scrollTop = 0;
    if (els.modalCard) els.modalCard.scrollTop = 0;
    if (els.modalGalleryThumbs) els.modalGalleryThumbs.scrollLeft = 0;
    var scrollbarW = window.innerWidth - document.documentElement.clientWidth;
    if (scrollbarW > 0) {
      document.documentElement.style.paddingRight = scrollbarW + "px";
    }
    document.documentElement.classList.add("is-modal-open");
    document.body.classList.add("is-modal-open");
    els.modalClose.focus({ preventScroll: true });

    if (car && car.id) {
      trackAnalytics({
        eventType: "car_view",
        carId: car.id,
        carTitle: car.title + (car.year ? " (" + car.year + ")" : "")
      });
    }
  }

  function closeCarModal() {
    if (els.modal.hidden) return;
    state.activeModalCar = null;
    closePhotoLightbox();
    stopModalMedia();
    els.modal.hidden = true;
    document.documentElement.classList.remove("is-modal-open");
    document.body.classList.remove("is-modal-open");
    document.documentElement.style.paddingRight = "";
    if (state.lastFocusedEl && typeof state.lastFocusedEl.focus === "function") {
      state.lastFocusedEl.focus({ preventScroll: true });
    }
  }

  function normalizeWheelDeltaY(e) {
    var dy = Number(e.deltaY) || 0;
    if (e.deltaMode === 1) return dy * 32;
    if (e.deltaMode === 2) return dy * window.innerHeight;
    return dy;
  }

  function getModalScrollTarget() {
    if (els.modalBody) {
      var bodyOv = window.getComputedStyle(els.modalBody).overflowY;
      if ((bodyOv === "auto" || bodyOv === "scroll") && els.modalBody.scrollHeight > els.modalBody.clientHeight + 1) {
        return els.modalBody;
      }
    }
    if (els.modalCard && els.modalCard.scrollHeight > els.modalCard.clientHeight + 1) {
      return els.modalCard;
    }
    return null;
  }

  function getSelectedLocation() {
    var id = els.calcLocation.value;
    if (!id) return null;
    for (var i = 0; i < locations.length; i++) {
      if (locations[i].id === id) return locations[i];
    }
    return null;
  }

  function syncCalculatorControlsState() {
    var fuel = els.calcFuelType.value;
    var vehicle = els.calcVehicleType.value;
    var isElectric = fuel === "electric";
    var isMoto = vehicle === "moto";

    els.calcYear.disabled = isElectric;
    els.calcBatteryWrap.hidden = !isElectric;
    els.calcMotoCcWrap.hidden = isElectric || !isMoto;
    els.calcEngineLitersWrap.hidden = isElectric || isMoto;

    var loc = getSelectedLocation();
    els.calcCustomUsaWrap.hidden = !(loc && loc.isCustom);

    var auctionMeta =
      (calcEngine && calcEngine.AUCTIONS && calcEngine.AUCTIONS[els.calcAuction.value]) || null;
    if (auctionMeta) {
      var locked = auctionMeta.docsMode !== "states";
      els.calcDocs.disabled = locked;
    } else {
      els.calcDocs.disabled = false;
    }

    syncAllCustomSelects();
  }

  function buildEstimateText(res) {
    var fuelLabels = {
      petrol: "Бензин",
      diesel: "Дизель",
      electric: "Електро",
      hybrid: "Гібрид"
    };
    var loc = getSelectedLocation();
    var engineStr =
      res.fuelType === "electric"
        ? "Батарея: " + (els.calcBatteryKwh.value || 0) + " кВт·год"
        : res.vehicleType === "moto"
        ? "Об'єм: " + (els.calcMotoCc.value || 0) + " см³"
        : "Об'єм: " + (els.calcEngineLiters.value || "—") + " л, " + (els.calcYear.value || "—") + " р.";

    var portName = res.arrivalPort === "odessa" ? "Одеса" : res.arrivalPort === "klaipeda" ? "Клайпеда" : "Не обрано";

    var lines = [
      "Розрахунок авто з аукціону — Любе Авто Мостиська",
      "Аукціон: " + (res.auctionLabel || "Не обрано") + (loc ? " (" + loc.name + ")" : ""),
      "Авто: " + (res.vehicleLabel || "Не обрано") + ", " + (fuelLabels[res.fuelType] || "Не обрано") + " (" + engineStr + ")",
      "Порт прибуття: " + portName,
      "— Ціна лота: " + formatUsdBadge(res.lotPrice),
      "— Аукціонний збір: " + formatUsdBadge(res.auctionFee),
      "— Доставка по США: " + formatUsdBadge(res.deliveryUsa),
      "— Документи на експорт: " + formatUsdBadge(res.exportDocs),
      "— Доставка з США" + (res.departurePort ? " (" + res.departurePort + ")" : "") + ": " + (res.seaAvailable ? formatUsdBadge(res.seaFreight) : "недоступно")
    ];

    if (res.arrivalPort === "odessa") {
      lines.push("— Вигрузка з порту Одеса + брокер: " + formatUsdBadge(res.odessaUnloadBroker));
    } else if (res.arrivalPort === "klaipeda") {
      lines.push(
        "— Вигрузка Клайпеда: " + formatUsdBadge(res.unloadKlaipeda),
        "— Доставка Клайпеда - Львів: " + formatUsdBadge(res.klaipedaLviv),
        "— Доставка на митницю: " + formatUsdBadge(res.deliveryToCustoms),
        "— Брокерські послуги: " + formatUsdBadge(res.brokerFee)
      );
    }

    lines.push(
      "— Кордон та спец. транспорт: " + formatUsdBadge(res.borderSpecialFee),
      "— Акциз: " + formatUsdBadge(res.excise),
      "— Ввізне мито: " + formatUsdBadge(res.importDuty),
      "— ПДВ: " + formatUsdBadge(res.vat)
    );

    if (res.nonVatFee > 0) {
      lines.push("— Фінансовий збір за НЕ сплату ПДВ: " + formatUsdBadge(res.nonVatFee));
    }

    lines.push("— Комісія ЛюбеАвто: " + formatUsdBadge(res.lubeCommission));
    if (res.insuranceFee > 0) lines.push("— Страхування: " + formatUsdBadge(res.insuranceFee));
    if (res.wireTransferFee > 0) lines.push("— Комісія за переказ коштів: " + formatUsdBadge(res.wireTransferFee));

    lines.push("ВСЬОГО ЦІНА З ДОСТАВКОЮ: " + formatUsdSpaced(res.totalUsd) + " (" + formatUah(res.totalUah) + ")");
    return lines.join("\n");
  }

  function updateCalculator() {
    if (!hasCalcDom() || !calcEngine) return;
    syncCalculatorControlsState();

    var loc = getSelectedLocation();
    var arrivalPort = els.calcArrivalPort.value;
    var baseUsaDelivery = loc ? (loc.isCustom ? Number(els.calcCustomUsaFee.value) : loc.deliveryUsd) : 0;
    var departurePortKlaipeda = loc ? (loc.isCustom ? els.calcCustomPort.value : loc.portKlaipeda) : "";
    var departurePortOdessa = loc ? (loc.isCustom ? els.calcCustomPort.value : loc.portOdessa) : "";

    var res = calcEngine.calculateAuctionImport({
      arrivalPort: arrivalPort,
      vehicleType: els.calcVehicleType.value,
      fuelType: els.calcFuelType.value,
      year: els.calcYear.value,
      engineLiters: Number(els.calcEngineLiters.value),
      motoCc: Number(els.calcMotoCc.value),
      batteryKwh: Number(els.calcBatteryKwh.value),
      price: Number(els.calcPrice.value),
      auction: els.calcAuction.value,
      docsState: els.calcDocs.value,
      locationSelected: Boolean(loc),
      baseUsaDeliveryUsd: baseUsaDelivery,
      portKlaipeda: departurePortKlaipeda,
      portOdessa: departurePortOdessa,
      odessaSupported: !loc ? true : loc.isCustom ? true : loc.odessaSupported,
      seaKlaipedaUsd: !loc || loc.isCustom ? undefined : loc.seaKlaipedaUsd,
      seaOdessaUsd: !loc || loc.isCustom ? undefined : loc.seaOdessaUsd,
      noElectricSeaSurcharge: Boolean(loc && loc.noElectricSeaSurcharge),
      insuranceEnabled: els.calcInsurance.checked,
      wireEnabled: els.calcWireFee.checked,
      usdToUah: (config.rates && config.rates.usdToUah) || 41.5,
      eurToUsd: (config.rates && config.rates.eurToUsd) || 1.11044
    });

    state.lastCalculation = res;

    els.resAuctionFee.textContent = formatUsdBadge(res.auctionFee);
    els.resDeliveryUsa.textContent = formatUsdBadge(res.deliveryUsa);
    els.resExportDocs.textContent = formatUsdBadge(res.exportDocs);

    els.labelSeaFreight.textContent = res.departurePort
      ? "Доставка з США - " + res.departurePort
      : "Доставка з США";
    els.resSeaFreight.textContent = res.seaAvailable ? formatUsdBadge(res.seaFreight) : "Н/Д";

    var isOdessa = res.arrivalPort === "odessa";
    els.rowUnloadKlaipeda.hidden = isOdessa;
    els.rowKlaipedaLviv.hidden = isOdessa;
    els.rowDeliveryCustoms.hidden = isOdessa;
    els.rowBrokerFee.hidden = isOdessa;
    els.rowOdessaUnload.hidden = !isOdessa;

    els.resUnloadKlaipeda.textContent = formatUsdBadge(res.unloadKlaipeda);
    els.resKlaipedaLviv.textContent = formatUsdBadge(res.klaipedaLviv);
    els.resDeliveryCustoms.textContent = formatUsdBadge(res.deliveryToCustoms);
    els.resOdessaUnload.textContent = formatUsdBadge(res.odessaUnloadBroker);

    els.resBorderSpec.textContent = formatUsdBadge(res.borderSpecialFee);
    els.resExcise.textContent = formatUsdBadge(res.excise);
    els.resImportDuty.textContent = formatUsdBadge(res.importDuty);
    els.resVat.textContent = formatUsdBadge(res.vat);

    els.rowNonVatFee.hidden = res.nonVatFee <= 0;
    els.resNonVatFee.textContent = formatUsdBadge(res.nonVatFee);
    els.resBrokerFee.textContent = formatUsdBadge(res.brokerFee);
    els.resLubeCommission.textContent = formatUsdBadge(res.lubeCommission);
    els.resInsurance.textContent = formatUsdBadge(res.insuranceBase);

    els.labelWireFee.textContent = res.isCanada
      ? "Комісія за переказ коштів в Канаду"
      : "Комісія за переказ коштів в США";
    els.resWireFee.textContent = formatUsdBadge(res.wireBase);

    els.calcCommercialWarning.hidden = !res.isCommercialWarning;
    els.calcOdessaWarning.hidden = res.seaAvailable;

    els.resTotalUsd.textContent = res.seaAvailable ? formatUsdSpaced(res.totalUsd) : "Недоступно";
    els.resTotalUah.textContent = res.seaAvailable ? formatUah(res.totalUah) : "Оберіть порт Клайпеда";

    var baseTg = sanitizeHref(config.telegramUrl, ["https", "http"], "https://t.me/+380677002300");
    els.sendCalcTgBtn.href = appendQueryParam(baseTg, "text", buildEstimateText(res));
  }

  function clearCalculator() {
    els.calcArrivalPort.value = "";
    els.calcVehicleType.value = "";
    els.calcFuelType.value = "";
    els.calcYear.value = "";
    els.calcEngineLiters.value = "";
    els.calcMotoCc.value = "";
    els.calcBatteryKwh.value = "";
    els.calcPrice.value = "";
    els.calcAuction.value = "";
    clearLocationSelection(true);
    renderLocationList("");
    els.calcDocs.value = "";
    els.calcInsurance.checked = true;
    els.calcWireFee.checked = false;
    updateCalculator();
    showToast("Поля калькулятора очищено");
  }

  function copyEstimate() {
    if (!state.lastCalculation) return;
    var text = buildEstimateText(state.lastCalculation);

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(function () {
          showToast("Розрахунок скопійовано в буфер обміну");
        })
        .catch(function () {
          fallbackCopy(text);
        });
    } else {
      fallbackCopy(text);
    }
  }

  function fallbackCopy(text) {
    var area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    try {
      document.execCommand("copy");
      showToast("Розрахунок скопійовано в буфер обміну");
    } catch (e) {
      showToast("Не вдалося скопіювати автоматично");
    }
    document.body.removeChild(area);
  }

  function setActiveNav(sectionName) {
    els.navLinks.forEach(function (link) {
      link.classList.toggle("is-active", link.getAttribute("data-nav") === sectionName);
    });
  }

  function bindEvents() {
    if (hasLotDom()) {
      els.filterBrand.addEventListener("change", function (e) {
        state.filters.brand = e.target.value;
        renderCars();
      });
      if (els.filterBody) {
        els.filterBody.addEventListener("change", function (e) {
          state.filters.body = e.target.value;
          renderCars();
        });
      }
      els.filterFuel.addEventListener("change", function (e) {
        state.filters.fuel = e.target.value;
        renderCars();
      });
      if (els.filterStatus) {
        els.filterStatus.addEventListener("change", function (e) {
          state.filters.status = e.target.value;
          renderCars();
        });
      }

      if (els.lotFilters) {
        els.lotFilters.addEventListener("submit", function (e) {
          e.preventDefault();
        });
      }

      function bindRangePair(cfg) {
        function syncSlider(changedEnd) {
          if (!cfg.sliderMin || !cfg.sliderMax) return;
          var minVal = changedEnd === "min" ? Number(cfg.sliderMin.value) : cfg.getMin();
          var maxVal = changedEnd === "max" ? Number(cfg.sliderMax.value) : cfg.getMax();
          if (changedEnd === "min" && minVal > maxVal) minVal = maxVal;
          if (changedEnd === "max" && maxVal < minVal) maxVal = minVal;
          cfg.setMin(minVal);
          cfg.setMax(maxVal);
          cfg.markTouched();
          updateDualRangeUI();
          if (cfg.numFrom) cfg.numFrom.value = String(cfg.getMin());
          if (cfg.numTo) cfg.numTo.value = String(cfg.getMax());
          renderCars();
        }

        function applyManual(side, isCommit) {
          var inputEl = side === "from" ? cfg.numFrom : cfg.numTo;
          if (!inputEl) return;
          var minBound = cfg.getMinBound();
          var maxBound = cfg.getMaxBound();
          var rawText = String(inputEl.value || "").trim();

          if (!rawText) {
            if (!isCommit) return;
            if (side === "from") {
              cfg.setMin(minBound);
            } else {
              cfg.setMax(maxBound);
            }
            cfg.markTouched();
            inputEl.value = String(side === "from" ? cfg.getMin() : cfg.getMax());
            updateDualRangeUI();
            renderCars();
            return;
          }

          var parsed = Math.round(Number(rawText));
          if (!Number.isFinite(parsed)) return;

          if (!isCommit) {
            // Do not clamp partial typing (e.g., typing "20" on the way to "2015")
            if (parsed < minBound || parsed > maxBound) return;
            if (side === "from") {
              cfg.setMin(parsed);
              if (parsed > cfg.getMax()) cfg.setMax(parsed);
            } else {
              cfg.setMax(parsed);
              if (parsed < cfg.getMin()) cfg.setMin(parsed);
            }
            cfg.markTouched();
            updateDualRangeUI();
            renderCars();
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
          updateDualRangeUI();
          renderCars();
        }

        if (cfg.sliderMin && cfg.sliderMax && cfg.sliderMin.parentNode) {
          var rangeWrap = cfg.sliderMin.parentNode;
          function prioritizeClosestThumb(clientX) {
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
            prioritizeClosestThumb(e.clientX);
          });
          rangeWrap.addEventListener(
            "touchstart",
            function (e) {
              if (e.touches && e.touches.length === 1) {
                prioritizeClosestThumb(e.touches[0].clientX);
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

      bindRangePair({
        sliderMin: els.filterYearMin,
        sliderMax: els.filterYearMax,
        numFrom: els.filterYearFrom,
        numTo: els.filterYearTo,
        getMinBound: function () { return state.bounds.minYear; },
        getMaxBound: function () { return state.bounds.maxYear; },
        getMin: function () { return state.filters.yearMin; },
        getMax: function () { return state.filters.yearMax; },
        setMin: function (v) { state.filters.yearMin = v; },
        setMax: function (v) { state.filters.yearMax = v; },
        markTouched: function () { state.filters.yearTouched = true; }
      });

      bindRangePair({
        sliderMin: els.filterPriceMin,
        sliderMax: els.filterPriceMax,
        numFrom: els.filterPriceFrom,
        numTo: els.filterPriceTo,
        getMinBound: function () { return state.bounds.minPrice; },
        getMaxBound: function () { return state.bounds.maxPrice; },
        getMin: function () { return state.filters.priceMin; },
        getMax: function () { return state.filters.priceMax; },
        setMin: function (v) { state.filters.priceMin = v; },
        setMax: function (v) { state.filters.priceMax = v; },
        markTouched: function () { state.filters.priceTouched = true; }
      });

      els.filterSort.addEventListener("change", function (e) {
        state.filters.sort = e.target.value;
        renderCars();
      });

      if (els.resetFiltersBtn) els.resetFiltersBtn.addEventListener("click", resetFilters);
      if (els.emptyResetBtn) els.emptyResetBtn.addEventListener("click", resetFilters);
    }

    if (hasCalcDom()) {
      els.calcForm.addEventListener("input", function (e) {
        if (e.target === els.locationSearch) return;
        updateCalculator();
      });
      els.calcForm.addEventListener("change", function (e) {
        if (e.target === els.locationSearch) return;
        updateCalculator();
      });
      if (els.calcWireFee) els.calcWireFee.addEventListener("change", updateCalculator);

      if (els.locationTrigger) {
        els.locationTrigger.addEventListener("click", function () {
          if (els.locationPopover.hidden) {
            openLocationPopover();
          } else {
            closeLocationPopover();
          }
        });
      }
      if (els.locationSearch) {
        els.locationSearch.addEventListener("input", function (e) {
          renderLocationList(e.target.value);
        });
        els.locationSearch.addEventListener("keydown", function (e) {
          if (e.key === "Enter") {
            e.preventDefault();
            var firstItem = els.locationList.querySelector(".la-combo-item");
            if (firstItem) firstItem.click();
          }
        });
      }
      if (els.calcRecalcBtn) {
        els.calcRecalcBtn.addEventListener("click", function () {
          updateCalculator();
          showToast("Розрахунок оновлено");
        });
      }
      if (els.calcClearBtn) els.calcClearBtn.addEventListener("click", clearCalculator);
      if (els.copyEstimateBtn) els.copyEstimateBtn.addEventListener("click", copyEstimate);
    }

    document.addEventListener("click", function (e) {
      var insideHeaderPhone =
        (els.headerPhonePopover && els.headerPhonePopover.contains(e.target)) ||
        (els.headerPhone && els.headerPhone.contains(e.target));
      if (!insideHeaderPhone) {
        closeHeaderPhonePopover();
      }
      if (hasCalcDom() || hasLotDom()) {
        var insideLocation = els.locationCombobox && els.locationCombobox.contains(e.target);
        var insideCustomSelect = customSelects.some(function (cs) {
          return cs.container && cs.container.contains(e.target);
        });
        if (!insideLocation && !insideCustomSelect) {
          closeAllDropdowns(els.headerPhonePopover);
        }
      }
    });

    if (els.modal) {
      if (els.modalClose) els.modalClose.addEventListener("click", closeCarModal);
      if (els.modalImg) {
        els.modalImg.addEventListener("click", openPhotoLightbox);
      }
      if (els.modalPhotoExpand) {
        els.modalPhotoExpand.addEventListener("click", function (e) {
          if (e && e.stopPropagation) e.stopPropagation();
          openPhotoLightbox();
        });
      }
      if (els.modalGalleryPrev) {
        els.modalGalleryPrev.addEventListener("click", function () {
          stepModalGallery(-1);
        });
      }
      if (els.modalGalleryNext) {
        els.modalGalleryNext.addEventListener("click", function () {
          stepModalGallery(1);
        });
      }
      if (els.modalGalleryThumbs) {
        els.modalGalleryThumbs.addEventListener(
          "wheel",
          function (e) {
            if (Math.abs(e.deltaY) >= Math.abs(e.deltaX) && e.deltaY !== 0) {
              e.preventDefault();
              e.stopPropagation();
              els.modalGalleryThumbs.scrollLeft += normalizeWheelDeltaY(e);
            }
          },
          { passive: false }
        );
      }
      els.modal.addEventListener(
        "wheel",
        function (e) {
          if (els.modal.hidden) return;
          if (e.target && e.target.tagName === "IFRAME") return;
          if (els.modalGalleryThumbs && els.modalGalleryThumbs.contains(e.target)) return;

          var dy = normalizeWheelDeltaY(e);
          if (dy === 0) return;

          var scrollEl = getModalScrollTarget();
          if (!scrollEl) {
            e.preventDefault();
            return;
          }

          if (scrollEl.contains(e.target)) {
            var atTop = scrollEl.scrollTop <= 0;
            var atBottom = scrollEl.scrollTop + scrollEl.clientHeight >= scrollEl.scrollHeight - 1;
            if ((dy < 0 && atTop) || (dy > 0 && atBottom)) {
              e.preventDefault();
            }
            return;
          }

          e.preventDefault();
          scrollEl.scrollTop += dy;
        },
        { passive: false }
      );
      els.modal.addEventListener(
        "touchmove",
        function (e) {
          if (els.modal.hidden) return;
          var scrollEl = getModalScrollTarget();
          if (!scrollEl || e.target === els.modal) {
            e.preventDefault();
          }
        },
        { passive: false }
      );
      els.modal.addEventListener("click", function (e) {
        if (e.target === els.modal) closeCarModal();
      });
    }

    if (els.lightbox) {
      if (els.lightboxClose) els.lightboxClose.addEventListener("click", closePhotoLightbox);
      if (els.lightboxZoomIn) {
        els.lightboxZoomIn.addEventListener("click", function (e) {
          if (e && e.stopPropagation) e.stopPropagation();
          setLightboxZoom(Math.round((state.lightboxZoom + LIGHTBOX_ZOOM_STEP) * 10) / 10, { animate: true });
        });
      }
      if (els.lightboxZoomOut) {
        els.lightboxZoomOut.addEventListener("click", function (e) {
          if (e && e.stopPropagation) e.stopPropagation();
          setLightboxZoom(Math.round((state.lightboxZoom - LIGHTBOX_ZOOM_STEP) * 10) / 10, { animate: true });
        });
      }
      if (els.lightboxZoomReset) {
        els.lightboxZoomReset.addEventListener("click", function (e) {
          if (e && e.stopPropagation) e.stopPropagation();
          resetLightboxZoom(true);
        });
      }
      if (els.lightboxPrev) {
        els.lightboxPrev.addEventListener("click", function (e) {
          if (e && e.stopPropagation) e.stopPropagation();
          stepPhotoLightbox(-1);
        });
      }
      if (els.lightboxNext) {
        els.lightboxNext.addEventListener("click", function (e) {
          if (e && e.stopPropagation) e.stopPropagation();
          stepPhotoLightbox(1);
        });
      }
      els.lightbox.addEventListener("click", function (e) {
        if (lbSuppressBackdropClick) {
          lbSuppressBackdropClick = false;
          return;
        }
        if (e.target === els.lightbox || e.target === els.lightboxStage) {
          closePhotoLightbox();
        }
      });
      els.lightbox.addEventListener(
        "wheel",
        function (e) {
          if (els.lightbox.hidden) return;
          e.preventDefault();
          var factor = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0022));
          setLightboxZoom(state.lightboxZoom * factor, {
            clientX: e.clientX,
            clientY: e.clientY,
            animate: false
          });
        },
        { passive: false }
      );

      var lbLastTouchTime = 0;

      if (els.lightboxImg) {
        els.lightboxImg.addEventListener("dragstart", function (e) {
          e.preventDefault();
        });
        els.lightboxImg.addEventListener("dblclick", function (e) {
          e.preventDefault();
          e.stopPropagation();
          if (Date.now() - lbLastTouchTime < 500) return;
          toggleLightboxZoomAt(e.clientX, e.clientY);
        });

        var lbMouseDown = false;
        var lbDragMoved = false;
        var lbDragStartX = 0;
        var lbDragStartY = 0;
        var lbStartPanX = 0;
        var lbStartPanY = 0;

        els.lightboxImg.addEventListener("mousedown", function (e) {
          if (e.button !== 0 || state.lightboxZoom <= LIGHTBOX_MIN_ZOOM + 0.01) return;
          e.preventDefault();
          lbMouseDown = true;
          lbDragMoved = false;
          lbDragStartX = e.clientX;
          lbDragStartY = e.clientY;
          lbStartPanX = state.lightboxPanX;
          lbStartPanY = state.lightboxPanY;
        });

        window.addEventListener("mousemove", function (e) {
          if (!lbMouseDown) return;
          var dx = e.clientX - lbDragStartX;
          var dy = e.clientY - lbDragStartY;
          if (Math.hypot(dx, dy) > 4) {
            lbDragMoved = true;
            lbSuppressBackdropClick = true;
          }
          var bounded = clampLightboxPan(lbStartPanX + dx, lbStartPanY + dy, state.lightboxZoom);
          state.lightboxPanX = bounded.x;
          state.lightboxPanY = bounded.y;
          applyLightboxZoomTransform(false);
        });

        window.addEventListener("mouseup", function () {
          if (!lbMouseDown) return;
          lbMouseDown = false;
          applyLightboxZoomTransform(true);
          if (lbDragMoved) {
            setTimeout(function () {
              lbSuppressBackdropClick = false;
            }, 0);
          }
        });
      }

      var lbTouchMode = "none";
      var lbTouchStartX = 0;
      var lbTouchStartY = 0;
      var lbTouchStartPanX = 0;
      var lbTouchStartPanY = 0;
      var lbPinchStartDist = 0;
      var lbPinchStartScale = 1;
      var lbPinchMidX = 0;
      var lbPinchMidY = 0;
      var lbPinchMoved = false;
      var lbLastTapAt = 0;
      var lbLastTapX = 0;
      var lbLastTapY = 0;

      if (els.lightboxStage) {
        els.lightboxStage.addEventListener(
          "touchstart",
          function (e) {
            lbLastTouchTime = Date.now();
            if (!e.touches) return;
            if (e.target && e.target.closest && e.target.closest(".lightbox__nav")) {
              lbTouchMode = "none";
              return;
            }
            if (e.touches.length === 2) {
              var t0 = e.touches[0];
              var t1 = e.touches[1];
              lbTouchMode = "pinch";
              lbPinchMoved = true;
              lbPinchStartDist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY) || 1;
              lbPinchStartScale = state.lightboxZoom;
              lbPinchMidX = (t0.clientX + t1.clientX) / 2;
              lbPinchMidY = (t0.clientY + t1.clientY) / 2;
              lbTouchStartPanX = state.lightboxPanX;
              lbTouchStartPanY = state.lightboxPanY;
            } else if (e.touches.length === 1) {
              lbTouchMode = state.lightboxZoom > LIGHTBOX_MIN_ZOOM + 0.01 ? "pan" : "swipe";
              lbPinchMoved = false;
              lbTouchStartX = e.touches[0].clientX;
              lbTouchStartY = e.touches[0].clientY;
              lbTouchStartPanX = state.lightboxPanX;
              lbTouchStartPanY = state.lightboxPanY;
            }
          },
          { passive: true }
        );

        els.lightboxStage.addEventListener(
          "touchmove",
          function (e) {
            if (!e.touches || els.lightbox.hidden) return;
            if (e.touches.length === 2 && lbTouchMode === "pinch") {
              e.preventDefault();
              var t0 = e.touches[0];
              var t1 = e.touches[1];
              var curDist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
              var curMidX = (t0.clientX + t1.clientX) / 2;
              var curMidY = (t0.clientY + t1.clientY) / 2;
              var prevMidScale = state.lightboxZoom;
              var nextScale = Math.max(
                LIGHTBOX_MIN_ZOOM,
                Math.min(LIGHTBOX_MAX_ZOOM, lbPinchStartScale * (curDist / lbPinchStartDist))
              );
              if (nextScale < LIGHTBOX_MIN_ZOOM + 0.04) nextScale = LIGHTBOX_MIN_ZOOM;
              var stageRect = els.lightboxStage.getBoundingClientRect();
              var cx = curMidX - (stageRect.left + stageRect.width / 2);
              var cy = curMidY - (stageRect.top + stageRect.height / 2);
              var ratio = nextScale / prevMidScale;
              var targetX = nextScale > LIGHTBOX_MIN_ZOOM + 0.001
                ? cx - (cx - state.lightboxPanX) * ratio + (curMidX - lbPinchMidX)
                : 0;
              var targetY = nextScale > LIGHTBOX_MIN_ZOOM + 0.001
                ? cy - (cy - state.lightboxPanY) * ratio + (curMidY - lbPinchMidY)
                : 0;
              lbPinchMidX = curMidX;
              lbPinchMidY = curMidY;
              var bounded = clampLightboxPan(targetX, targetY, nextScale);
              state.lightboxZoom = nextScale;
              state.lightboxPanX = bounded.x;
              state.lightboxPanY = bounded.y;
              applyLightboxZoomTransform(false);
            } else if (e.touches.length === 1 && lbTouchMode === "pan") {
              e.preventDefault();
              var dxPan = e.touches[0].clientX - lbTouchStartX;
              var dyPan = e.touches[0].clientY - lbTouchStartY;
              if (Math.hypot(dxPan, dyPan) > 6) lbSuppressBackdropClick = true;
              var panBounded = clampLightboxPan(lbTouchStartPanX + dxPan, lbTouchStartPanY + dyPan, state.lightboxZoom);
              state.lightboxPanX = panBounded.x;
              state.lightboxPanY = panBounded.y;
              applyLightboxZoomTransform(false);
            }
          },
          { passive: false }
        );

        els.lightboxStage.addEventListener("touchend", function (e) {
          if (!e.touches) return;
          if (lbTouchMode === "pinch" && e.touches.length === 1) {
            lbTouchMode = state.lightboxZoom > LIGHTBOX_MIN_ZOOM + 0.01 ? "pan" : "none";
            lbTouchStartX = e.touches[0].clientX;
            lbTouchStartY = e.touches[0].clientY;
            lbTouchStartPanX = state.lightboxPanX;
            lbTouchStartPanY = state.lightboxPanY;
            applyLightboxZoomTransform(true);
            return;
          }
          if (e.touches.length === 0) {
            var prevMode = lbTouchMode;
            lbTouchMode = "none";
            applyLightboxZoomTransform(true);
            if (lbSuppressBackdropClick) {
              setTimeout(function () {
                lbSuppressBackdropClick = false;
              }, 60);
            }
            if (!e.changedTouches || e.changedTouches.length !== 1 || lbPinchMoved) return;
            var touch = e.changedTouches[0];
            var dx = touch.clientX - lbTouchStartX;
            var dy = touch.clientY - lbTouchStartY;
            var movedDist = Math.hypot(dx, dy);

            if (movedDist < 10 && touch.target === els.lightboxImg) {
              var now = Date.now();
              if (now - lbLastTapAt < 300 && Math.hypot(touch.clientX - lbLastTapX, touch.clientY - lbLastTapY) < 28) {
                lbLastTapAt = 0;
                toggleLightboxZoomAt(touch.clientX, touch.clientY);
                return;
              }
              lbLastTapAt = now;
              lbLastTapX = touch.clientX;
              lbLastTapY = touch.clientY;
            } else if (prevMode === "swipe" && Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy)) {
              stepPhotoLightbox(dx < 0 ? 1 : -1);
            }
          }
        });

        els.lightboxStage.addEventListener("touchcancel", function () {
          lbTouchMode = "none";
          lbSuppressBackdropClick = false;
          applyLightboxZoomTransform(true);
        });
      }

      window.addEventListener("resize", function () {
        if (!els.lightbox.hidden && state.lightboxZoom > LIGHTBOX_MIN_ZOOM + 0.001) {
          var clamped = clampLightboxPan(state.lightboxPanX, state.lightboxPanY, state.lightboxZoom);
          state.lightboxPanX = clamped.x;
          state.lightboxPanY = clamped.y;
          applyLightboxZoomTransform(false);
        }
      });
    }

    function trapFocusWithin(containerEl, e) {
      if (!containerEl || e.key !== "Tab") return;
      var candidates = Array.prototype.slice
        .call(
          containerEl.querySelectorAll(
            'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        )
        .filter(function (el) {
          return !el.hidden && el.offsetParent !== null;
        });
      if (candidates.length === 0) return;
      var first = candidates[0];
      var last = candidates[candidates.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first || !containerEl.contains(document.activeElement)) {
          e.preventDefault();
          last.focus();
        }
      } else if (document.activeElement === last || !containerEl.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", function (e) {
      if (e.key === "Tab") {
        if (els.lightbox && !els.lightbox.hidden) {
          trapFocusWithin(els.lightbox, e);
          return;
        }
        if (els.modal && !els.modal.hidden) {
          trapFocusWithin(els.modalCard || els.modal, e);
          return;
        }
      }
      if (e.key === "Escape") {
        if (els.lightbox && !els.lightbox.hidden) {
          closePhotoLightbox();
          return;
        }
        if (els.modal && !els.modal.hidden) closeCarModal();
        if (els.mobileMenu && !els.mobileMenu.hidden) closeMobileMenu(true);
        closeAllDropdowns(null);
      } else if (els.lightbox && !els.lightbox.hidden) {
        if (e.key === "ArrowLeft") {
          stepPhotoLightbox(-1);
        } else if (e.key === "ArrowRight") {
          stepPhotoLightbox(1);
        } else if (e.key === "+" || e.key === "=") {
          e.preventDefault();
          setLightboxZoom(Math.round((state.lightboxZoom + LIGHTBOX_ZOOM_STEP) * 10) / 10, { animate: true });
        } else if (e.key === "-" || e.key === "_") {
          e.preventDefault();
          setLightboxZoom(Math.round((state.lightboxZoom - LIGHTBOX_ZOOM_STEP) * 10) / 10, { animate: true });
        } else if (e.key === "0") {
          e.preventDefault();
          resetLightboxZoom(true);
        }
      } else if (els.modal && !els.modal.hidden) {
        if (e.key === "ArrowLeft") {
          stepModalGallery(-1);
        } else if (e.key === "ArrowRight") {
          stepModalGallery(1);
        } else if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "PageDown" || e.key === "PageUp") {
          var scrollTarget = getModalScrollTarget();
          e.preventDefault();
          if (scrollTarget) {
            var step = (e.key === "PageDown" || e.key === "PageUp")
              ? Math.round(scrollTarget.clientHeight * 0.85)
              : 72;
            scrollTarget.scrollTop += (e.key === "ArrowDown" || e.key === "PageDown") ? step : -step;
          }
        }
      }
    });

    function openMobileMenu() {
      if (!els.mobileMenu || !els.burgerBtn) return;
      closeHeaderPhonePopover();
      closeAllDropdowns(null);
      els.burgerBtn.setAttribute("aria-expanded", "true");
      els.burgerBtn.setAttribute("aria-label", "Закрити меню");
      els.mobileMenu.hidden = false;
      if (els.siteHeader) els.siteHeader.classList.add("is-menu-open");
      document.documentElement.classList.add("is-menu-open");
      document.body.classList.add("is-menu-open");
    }

    function closeMobileMenu(restoreFocus) {
      if (!els.mobileMenu || !els.burgerBtn) return;
      els.burgerBtn.setAttribute("aria-expanded", "false");
      els.burgerBtn.setAttribute("aria-label", "Відкрити меню");
      els.mobileMenu.hidden = true;
      if (els.siteHeader) els.siteHeader.classList.remove("is-menu-open");
      document.documentElement.classList.remove("is-menu-open");
      document.body.classList.remove("is-menu-open");
      if (restoreFocus) {
        els.burgerBtn.focus({ preventScroll: true });
      }
    }

    if (els.burgerBtn && els.mobileMenu) {
      els.burgerBtn.addEventListener("click", function () {
        if (els.mobileMenu.hidden) {
          openMobileMenu();
        } else {
          closeMobileMenu();
        }
      });

      els.mobileMenu.querySelectorAll("a").forEach(function (itemLink) {
        itemLink.addEventListener("click", function () {
          closeMobileMenu();
        });
      });

      window.addEventListener("resize", function () {
        if (window.innerWidth > 900 && els.mobileMenu && !els.mobileMenu.hidden) {
          closeMobileMenu();
        }
      });
    }

    els.navLinks.forEach(function (link) {
      link.addEventListener("click", function () {
        setActiveNav(link.getAttribute("data-nav"));
        closeMobileMenu();
      });
    });

    var lotEl = document.getElementById("lot");
    var calcEl = document.getElementById("calculator");
    if ("IntersectionObserver" in window && lotEl && calcEl) {
      var observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            setActiveNav(entry.target.id === "calculator" ? "calculator" : "lot");
          });
        },
        { rootMargin: "-40% 0px -45% 0px" }
      );
      observer.observe(lotEl);
      observer.observe(calcEl);
    }

    document.addEventListener("click", function (e) {
      if (e.defaultPrevented) return;
      var link = e.target && e.target.closest ? e.target.closest("a") : null;
      if (!link) return;
      var href = String(link.getAttribute("href") || "").trim();
      var channel = "";
      if (href.indexOf("tel:") === 0) {
        if (link === els.headerPhone && els.headerPhoneOpt2 && !els.headerPhoneOpt2.hidden) {
          return;
        }
        channel = /phone2|opt-2/i.test(link.id || "") ? "phone2" : "phone";
      } else if (
        /t\.me\/|telegram/i.test(href) ||
        link.id === "header-telegram-link" ||
        link.id === "mobile-telegram-link" ||
        link.id === "modal-tg-btn" ||
        link.id === "footer-tg-link" ||
        link.id === "about-tg-link" ||
        link.id === "send-calc-tg-btn"
      ) {
        channel = "telegram";
      }
      if (!channel) return;
      var modalCar = els.modal && !els.modal.hidden ? state.activeModalCar : null;
      trackAnalytics({
        eventType: "contact_click",
        contactChannel: channel,
        carId: modalCar ? modalCar.id : "",
        carTitle: modalCar ? modalCar.title : ""
      });
    });
  }

  function init() {
    cacheElements();
    var pageName = document.body && document.body.getAttribute("data-page");
    if (pageName) setActiveNav(pageName);
    trackAnalytics({ eventType: "page_view" });

    hydrateContacts();
    if (hasLotDom()) initFilterOptions();
    if (hasCalcDom()) initCalculatorSelects();
    initCustomSelects();
    if (hasLotDom()) renderCars();
    if (hasCalcDom()) updateCalculator();
    bindEvents();

    if (window.LubeAvtoStore && typeof window.LubeAvtoStore.loadPublicState === "function") {
      window.LubeAvtoStore
        .loadPublicState()
        .then(function (loaded) {
          if (!loaded) return;
          if (loaded.config) config = loaded.config;
          if (Array.isArray(loaded.cars)) cars = loaded.cars;
          hydrateContacts();
          if (hasLotDom()) {
            initFilterOptions();
            syncAllCustomSelects();
            renderCars();
          }
          if (hasCalcDom()) {
            syncAllCustomSelects();
            updateCalculator();
          }
        })
        .catch(function (err) {
          if (typeof console !== "undefined" && console.warn) {
            console.warn("Не вдалося завантажити дані кабінету менеджера:", err);
          }
        });
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
