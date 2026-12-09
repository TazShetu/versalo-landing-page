/**
 * Versalo Landing Page Interactivity
 *
 * Responsibilities:
 * 1. Validate the Starter signup form inline without reloading the page.
 * 2. Push the exact analytics event to window.dataLayer on valid signup.
 * 3. Power the interactive one-click Shopify translation preview in the hero.
 * 4. Toggle the full list of 30 supported storefront languages.
 */
(function () {
  "use strict";

  /* ------------------------------------------------------------------------
     1. Form Validation Helpers
     ------------------------------------------------------------------------ */

  /**
   * Validates the user's name.
   * Accepts any name that is not empty after trimming spaces, including
   * accented and non-Latin names (José, 李小龙, O'Connor).
   *
   * @param {string} rawName
   * @returns {string} Empty string if valid, otherwise the error message.
   */
  function validateName(rawName) {
    var trimmedName = rawName.trim();

    if (trimmedName.length === 0) {
      return "Please enter your name.";
    }

    return "";
  }

  /*
   * Email pattern, built from small named parts so it stays readable.
   *
   * The allowed characters match what browsers accept for <input type="email">
   * (WHATWG HTML spec). On top of that, the address must end in a real
   * top-level domain of 2+ letters, so "maya@shop" and "maya@1.2.3.4" fail.
   *
   * This rejects common copy-paste mistakes such as "maya@shop.com,",
   * "mailto:maya@shop.com", "<maya@shop.com>" and invisible characters.
   *
   * Known trade-off: addresses written with non-Latin characters
   * (e.g. 用户@例子.广告) or punycode top-level domains (.xn--p1ai) are
   * rejected. They are rare for store owners signing up in English.
   */
  var EMAIL_LOCAL_PART = "[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+"; // before the @
  var EMAIL_DOMAIN_LABEL = "[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?"; // "shop", "my-store"
  var EMAIL_TOP_LEVEL_DOMAIN = "[A-Za-z]{2,63}"; // "com", "co", "store"
  var EMAIL_PATTERN = new RegExp(
    "^" + EMAIL_LOCAL_PART + "@(?:" + EMAIL_DOMAIN_LABEL + "\\.)+" + EMAIL_TOP_LEVEL_DOMAIN + "$"
  );
  var EMAIL_MAX_LENGTH = 254; // longest address email servers accept

  /**
   * Validates an email address.
   *
   * @param {string} rawEmail
   * @returns {string} Empty string if valid, otherwise the error message.
   */
  function validateEmail(rawEmail) {
    var email = rawEmail.trim();
    var invalidEmailMessage = "Please enter a valid email address (for example, maya@yourstore.com).";

    if (email.length === 0) {
      return "Please enter your email address.";
    }

    if (email.length > EMAIL_MAX_LENGTH || !EMAIL_PATTERN.test(email)) {
      return invalidEmailMessage;
    }

    // The pattern allows dots before the "@", but not at the start, at the end,
    // or two in a row: ".maya@", "maya.@" and "ma..ya@" are all invalid.
    var localPart = email.split("@")[0];
    if (localPart.startsWith(".") || localPart.endsWith(".") || localPart.includes("..")) {
      return invalidEmailMessage;
    }

    return "";
  }

  /**
   * Displays an inline error message next to the given form input.
   */
  function showFieldError(inputElement, errorElement, message) {
    inputElement.setAttribute("aria-invalid", "true");
    errorElement.textContent = message;
    errorElement.hidden = false;
  }

  /**
   * Clears any visible inline error message for the given form input.
   */
  function clearFieldError(inputElement, errorElement) {
    inputElement.removeAttribute("aria-invalid");
    errorElement.textContent = "";
    errorElement.hidden = true;
  }

  /**
   * Pushes the required lead conversion event to window.dataLayer.
   */
  function trackStarterLead() {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({event: "generate_lead", plan: "starter"});
  }

  /* ------------------------------------------------------------------------
     2. Signup Form Controller
     ------------------------------------------------------------------------ */
  function setupSignupForm() {
    var form = document.getElementById("signup-form");
    var nameInput = document.getElementById("signup-name");
    var emailInput = document.getElementById("signup-email");
    var nameError = document.getElementById("signup-name-error");
    var emailError = document.getElementById("signup-email-error");
    var submitButton = document.getElementById("signup-submit");
    var successBox = document.getElementById("signup-success");
    var successTitle = document.getElementById("signup-success-title");
    var successDetail = document.getElementById("signup-success-detail");

    if (
      !form || !nameInput || !emailInput || !nameError || !emailError ||
      !submitButton || !successBox || !successTitle || !successDetail
    ) {
      return;
    }

    // One lead per email address. Emails that already signed up on this page
    // are stored here (lowercased), so a double-click or a repeat submit does
    // not push a duplicate generate_lead event.
    var signedUpEmails = {};

    // The "name|email" that the visible success message is about. Lets a
    // double-click (or pressing Enter twice) leave that message untouched.
    var shownSubmission = "";

    /**
     * Shows the success box. A repeat signup gets its own honest message,
     * so the visitor always knows why nothing new happened.
     */
    function showSuccessMessage(name, email, isNewSignup) {
      if (isNewSignup) {
        successTitle.textContent = "You are on the list for Starter.";
        successDetail.textContent =
          "Thanks, " + name + ". We sent your Shopify install link for Starter ($19/month) to " + email + ".";
      } else {
        successTitle.textContent = "You are already on the list for Starter.";
        successDetail.textContent =
          "Thanks, " + name + ". " + email + " is already signed up, so there is nothing else to do.";
      }

      successBox.hidden = false;
      successBox.scrollIntoView({ block: "nearest" });
    }

    function revalidateFieldIfInvalid(inputElement, errorElement, validator) {
      if (inputElement.getAttribute("aria-invalid") !== "true") {
        return;
      }

      var errorMessage = validator(inputElement.value);
      if (errorMessage === "") {
        clearFieldError(inputElement, errorElement);
      } else {
        showFieldError(inputElement, errorElement, errorMessage);
      }
    }

    nameInput.addEventListener("input", function () {
      revalidateFieldIfInvalid(nameInput, nameError, validateName);
    });

    emailInput.addEventListener("input", function () {
      revalidateFieldIfInvalid(emailInput, emailError, validateEmail);
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();

      var nameErrorMessage = validateName(nameInput.value);
      var emailErrorMessage = validateEmail(emailInput.value);

      if (nameErrorMessage !== "") {
        showFieldError(nameInput, nameError, nameErrorMessage);
      } else {
        clearFieldError(nameInput, nameError);
      }

      if (emailErrorMessage !== "") {
        showFieldError(emailInput, emailError, emailErrorMessage);
      } else {
        clearFieldError(emailInput, emailError);
      }

      // Stop and focus the first invalid field when validation fails
      if (nameErrorMessage !== "" || emailErrorMessage !== "") {
        successBox.hidden = true;
        if (nameErrorMessage !== "") {
          nameInput.focus();
        } else {
          emailInput.focus();
        }
        return;
      }

      // Valid submission: show the confirmation without reloading the page
      var cleanName = nameInput.value.trim();
      var cleanEmail = emailInput.value.trim();
      var emailKey = cleanEmail.toLowerCase();
      var submission = cleanName + "|" + emailKey;

      // Same values as the message already on screen (double-click or a second
      // Enter): nothing new happened, so leave that message exactly as it is.
      if (!successBox.hidden && submission === shownSubmission) {
        return;
      }

      var isNewSignup = !signedUpEmails[emailKey];
      if (isNewSignup) {
        signedUpEmails[emailKey] = true;
        trackStarterLead();
      }

      shownSubmission = submission;
      showSuccessMessage(cleanName, cleanEmail, isNewSignup);
    });

    // Everything is wired up, so the form can now be used (it ships disabled in the HTML)
    submitButton.disabled = false;
  }

  /* ------------------------------------------------------------------------
     3. Interactive Hero Storefront Translation Preview
     ------------------------------------------------------------------------ */
  /*
   * Demo content for each storefront language.
   * Prices use each market's own format: "62,00 €" in France, Germany and
   * Spain ("\u00a0" is a non-breaking space so "€" never wraps to a new line),
   * and "¥9,800" in Japan.
   */
  var STOREFRONT_LOCALES = {
    en: {
      url: "nordicbrew.shop/products/ceramic-pour-over",
      badge: "Original store · English",
      collection: "Coffee Gear",
      title: "Stoneware Pour-Over Carafe",
      copy: "Hand-glazed ceramic brewer with birch collar. Keeps filter coffee hot for morning service.",
      price: "$68",
      cart: "Add to cart",
      shipping: "Ships worldwide with tracked delivery."
    },
    fr: {
      url: "nordicbrew.shop/fr/products/carafe-filtre-en-gres",
      badge: "1-click translated · Français",
      collection: "Accessoires café",
      title: "Carafe filtre en grès",
      copy: "Cafetière filtre en céramique émaillée à la main, avec collier en bouleau. Garde le café filtre chaud pour le service du matin.",
      price: "62,00\u00a0€",
      cart: "Ajouter au panier",
      shipping: "Livraison suivie dans le monde entier."
    },
    de: {
      url: "nordicbrew.shop/de/products/steinzeug-handfilter-karaffe",
      badge: "1-click translated · Deutsch",
      collection: "Kaffeezubehör",
      title: "Steinzeug-Karaffe für Handfilter",
      copy: "Handglasierter Keramikfilter mit Manschette aus Birkenholz. Hält Filterkaffee beim Frühstücksservice heiß.",
      price: "62,00\u00a0€",
      cart: "In den Warenkorb",
      shipping: "Weltweiter Versand mit Sendungsverfolgung."
    },
    es: {
      url: "nordicbrew.shop/es/products/jarra-gres-cafe-filtro",
      badge: "1-click translated · Español",
      collection: "Accesorios para café",
      title: "Jarra de gres para café de filtro",
      copy: "Cafetera de cerámica esmaltada a mano con collarín de abedul. Mantiene caliente el café de filtro durante el servicio de la mañana.",
      price: "62,00\u00a0€",
      cart: "Añadir al carrito",
      shipping: "Envíos a todo el mundo con seguimiento."
    },
    ja: {
      // Japanese stores usually keep Latin-letter URL handles, because Japanese
      // characters turn into long %-encoded strings when a link is shared.
      url: "nordicbrew.shop/ja/products/ceramic-pour-over",
      badge: "1-click translated · 日本語",
      collection: "コーヒー用品",
      title: "ストーンウェア製 ハンドドリップサーバー",
      copy: "手作業で釉薬をかけた陶器製サーバー。白樺材のバンド付き。朝の営業中もドリップコーヒーを温かく保ちます。",
      price: "¥9,800",
      cart: "カートに追加",
      shipping: "追跡付きで世界中へお届けします。"
    }
  };

  function setupStorefrontPreview() {
    var langButtons = document.querySelectorAll(".lang-tab");
    var urlEl = document.getElementById("demo-url");
    var badgeEl = document.getElementById("demo-badge");
    var collectionEl = document.getElementById("demo-collection");
    var titleEl = document.getElementById("demo-product-title");
    var copyEl = document.getElementById("demo-product-copy");
    var priceEl = document.getElementById("demo-price");
    var cartEl = document.getElementById("demo-cart-label");
    var shippingEl = document.getElementById("demo-shipping");
    var detailsEl = document.getElementById("demo-details");

    if (langButtons.length === 0 || !titleEl || !detailsEl) {
      return;
    }

    function applyLocale(localeCode) {
      var localeData = STOREFRONT_LOCALES[localeCode];
      if (!localeData) {
        return;
      }

      urlEl.textContent = localeData.url;
      badgeEl.textContent = localeData.badge;
      collectionEl.textContent = localeData.collection;
      titleEl.textContent = localeData.title;
      copyEl.textContent = localeData.copy;
      priceEl.textContent = localeData.price;
      cartEl.textContent = localeData.cart;
      shippingEl.textContent = localeData.shipping;

      // Tell browsers and screen readers which language the product text is in
      // (correct voice, hyphenation and Japanese glyphs)
      detailsEl.setAttribute("lang", localeCode);

      langButtons.forEach(function (button) {
        var isSelected = button.getAttribute("data-lang") === localeCode;
        button.classList.toggle("is-active", isSelected);
        button.setAttribute("aria-pressed", isSelected ? "true" : "false");
      });
    }

    langButtons.forEach(function (button) {
      button.addEventListener("click", function () {
        var selectedLocale = button.getAttribute("data-lang");
        applyLocale(selectedLocale);
      });
    });
  }

  /* ------------------------------------------------------------------------
     4. Expandable 30-Language List Toggle
     ------------------------------------------------------------------------ */
  function setupLanguageListToggle() {
    var toggleButton = document.getElementById("languages-toggle");
    var extraList = document.getElementById("extra-languages");

    if (!toggleButton || !extraList) {
      return;
    }

    toggleButton.addEventListener("click", function () {
      var isCurrentlyExpanded = toggleButton.getAttribute("aria-expanded") === "true";
      var nextExpanded = !isCurrentlyExpanded;

      extraList.hidden = !nextExpanded;
      toggleButton.setAttribute("aria-expanded", nextExpanded ? "true" : "false");
      toggleButton.textContent = nextExpanded ? "Show fewer languages" : "View all 30 languages";
    });
  }

  /* ------------------------------------------------------------------------
     5. Initialize Page Modules
     ------------------------------------------------------------------------ */
  setupSignupForm();
  setupStorefrontPreview();
  setupLanguageListToggle();
})();
