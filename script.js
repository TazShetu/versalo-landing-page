/**
 * Versalo Landing Page Interactivity
 *
 * Responsibilities:
 * 1. Validate the Starter signup form inline without reloading the page.
 * 2. Push the exact analytics event to window.dataLayer on valid signup.
 * 3. Power the interactive one-click Shopify translation preview in the hero.
 *
 * The "View all 30 languages" list needs no script: it is a <details> element.
 */
(function () {
  "use strict";

  // Make sure the analytics list exists before anything pushes to it
  window.dataLayer = window.dataLayer || [];

  /* ------------------------------------------------------------------------
     1. Form Validation Helpers
     ------------------------------------------------------------------------ */

  var NAME_MAX_LENGTH = 100;

  // Characters that take up no room on screen: zero-width spaces and joiners.
  // A name made only of these looks empty, so it is treated as empty.
  var ZERO_WIDTH_CHARACTERS = /[​-‍⁠﻿]/g;

  // Characters that change the direction of the text after them. Inside a name
  // they could flip the rest of the success message, so they are removed.
  var TEXT_DIRECTION_CHARACTERS = /[‎‏‪-‮⁦-⁩]/g;

  /**
   * Returns the name as it is shown and compared: without text-direction
   * characters and without spaces at the start or end.
   *
   * @param {string} rawName
   * @returns {string}
   */
  function cleanName(rawName) {
    return rawName.replace(TEXT_DIRECTION_CHARACTERS, "").trim();
  }

  /**
   * Validates the user's name.
   * Accepts any name that has at least one visible character, including
   * accented and non-Latin names (José, 李小龙, O'Connor).
   *
   * @param {string} rawName
   * @returns {string} Empty string if valid, otherwise the error message.
   */
  function validateName(rawName) {
    var name = cleanName(rawName);
    var visibleName = name.replace(ZERO_WIDTH_CHARACTERS, "").trim();

    if (visibleName.length === 0) {
      return "Please enter your name.";
    }

    if (name.length > NAME_MAX_LENGTH) {
      return "Please use " + NAME_MAX_LENGTH + " characters or fewer for your name.";
    }

    return "";
  }

  /*
   * Email pattern, built from small named parts so it stays readable.
   *
   * "\p{L}" is a letter in any alphabet, "\p{M}" is an accent or vowel mark
   * attached to a letter, and "\p{N}" is a digit in any script. Using them
   * accepts addresses such as 用户@例子.广告 and user@пример.рф, not only
   * Latin ones. Versalo sells translation, so its signup form should not
   * turn away store owners who write in another alphabet.
   *
   * The address must end in a real top-level domain: 2+ letters ("com", "рф")
   * or the encoded form "xn--..." (.xn--p1ai). So "maya@shop" and
   * "maya@1.2.3.4" fail.
   *
   * This rejects common copy-paste mistakes such as "maya@shop.com,",
   * "mailto:maya@shop.com", "<maya@shop.com>" and invisible characters.
   *
   * Known trade-off: quoted names ("john doe"@shop.com) are rejected.
   * They are valid but almost never used.
   */
  var EMAIL_LETTERS_AND_DIGITS = "\\p{L}\\p{M}\\p{N}";
  var EMAIL_LOCAL_PART = "[" + EMAIL_LETTERS_AND_DIGITS + ".!#$%&'*+/=?^_`{|}~-]+"; // before the @
  var EMAIL_DOMAIN_LABEL =
    "[" + EMAIL_LETTERS_AND_DIGITS + "]" +
    "(?:[" + EMAIL_LETTERS_AND_DIGITS + "-]{0,61}[" + EMAIL_LETTERS_AND_DIGITS + "])?"; // "shop", "my-store"
  var EMAIL_TOP_LEVEL_DOMAIN = "(?:[\\p{L}\\p{M}]{2,63}|xn--[A-Za-z0-9-]{2,59})"; // "com", "store", "xn--p1ai"
  var EMAIL_PATTERN = new RegExp(
    "^" + EMAIL_LOCAL_PART + "@(?:" + EMAIL_DOMAIN_LABEL + "\\.)+" + EMAIL_TOP_LEVEL_DOMAIN + "$",
    "u" // "u" turns on the \p{...} letter classes
  );
  var EMAIL_MAX_LENGTH = 254; // longest address email servers accept
  var EMAIL_LOCAL_PART_MAX_LENGTH = 64; // longest part before the @ they accept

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

    var localPart = email.split("@")[0];
    if (localPart.length > EMAIL_LOCAL_PART_MAX_LENGTH) {
      return invalidEmailMessage;
    }

    // The pattern allows dots before the "@", but not at the start, at the end,
    // or two in a row: ".maya@", "maya.@" and "ma..ya@" are all invalid.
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
    try {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({event: "generate_lead", plan: "starter"});
    } catch (error) {
      // Analytics is broken or blocked (for example by a privacy extension).
      // The signup itself worked, so the visitor must not see a failure.
    }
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
    var scriptNote = document.getElementById("signup-script-note");
    var successBox = document.getElementById("signup-success");
    var successTitle = document.getElementById("signup-success-title");
    var successDetail = document.getElementById("signup-success-detail");

    if (
      !form || !nameInput || !emailInput || !nameError || !emailError ||
      !submitButton || !scriptNote || !successBox || !successTitle || !successDetail
    ) {
      return;
    }

    // One lead per email address. Emails that already signed up on this page
    // are stored here (lowercased), so a double-click or a repeat submit does
    // not push a duplicate generate_lead event.
    var signedUpEmails = {};

    // The name and email that the visible success message is about. They let a
    // double-click (or pressing Enter twice) leave that message untouched.
    // Kept as two separate values, so two different signups can never look alike.
    var shownName = "";
    var shownEmailKey = "";

    /**
     * Shows the success box. A repeat signup gets its own honest message,
     * so the visitor always knows why nothing new happened.
     */
    function showSuccessMessage(name, email, isNewSignup) {
      if (isNewSignup) {
        successTitle.textContent = "You are on the list for Starter.";
        successDetail.textContent =
          "Thanks, " + name + ". We will email your Shopify install link for Starter ($19/month) to " + email + ".";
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

    // As soon as a field changes, the success message no longer matches what
    // is in the form, so it is hidden until the next valid submit.
    nameInput.addEventListener("input", function () {
      successBox.hidden = true;
      revalidateFieldIfInvalid(nameInput, nameError, validateName);
    });

    emailInput.addEventListener("input", function () {
      successBox.hidden = true;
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
      var name = cleanName(nameInput.value);
      var email = emailInput.value.trim();
      var emailKey = email.toLowerCase();

      // Same values as the message already on screen (double-click or a second
      // Enter): nothing new happened, so leave that message exactly as it is.
      var isSameAsShownMessage = !successBox.hidden && name === shownName && emailKey === shownEmailKey;
      if (isSameAsShownMessage) {
        return;
      }

      var isNewSignup = !signedUpEmails[emailKey];
      signedUpEmails[emailKey] = true;
      shownName = name;
      shownEmailKey = emailKey;

      // The message comes first, so the visitor always gets an answer.
      // Analytics comes second and can never block it.
      showSuccessMessage(name, email, isNewSignup);

      if (isNewSignup) {
        trackStarterLead();
      }
    });

    // Everything is wired up, so the form can now be used.
    // (It ships disabled in the HTML, with a note that explains why.)
    submitButton.disabled = false;
    scriptNote.hidden = true;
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
     4. Initialize Page Modules
     ------------------------------------------------------------------------ */
  setupSignupForm();
  setupStorefrontPreview();
})();
