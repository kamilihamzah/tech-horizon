document.addEventListener("DOMContentLoaded", () => {
    const PAYPAL_USERNAME = "talentedtechguy";
    const FORM_ENDPOINT = "https://api.web3forms.com/submit";
    const SENDER_NAME = "Tech Horizon Support";

    const $ = (id) => document.getElementById(id);

    // ---------- Helpers ----------

    // Finds a hidden input by name inside a form, or creates it.
    function ensureHidden(form, name, value) {
        let input = form.querySelector(`input[name="${name}"]`);
        if (!input) {
            input = document.createElement("input");
            input.type = "hidden";
            input.name = name;
            form.appendChild(input);
        }
        if (value !== undefined) input.value = value;
        return input;
    }

    // Email rule: 6+ characters before the @, and a domain with a dot (any provider).
    function isEmailOk(value) {
        const email = value.trim();
        const parts = email.split("@");
        if (parts.length !== 2) return false;
        const local = parts[0];
        const domain = parts[1];
        if (local.length < 6) return false;
        if (!/^[A-Za-z0-9._%+\-]+$/.test(local)) return false;
        if (!/^[A-Za-z0-9\-]+(\.[A-Za-z0-9\-]+)+$/.test(domain)) return false;
        return domain.split(".").pop().length >= 2;
    }

    function updateEmailHint(input, hint, onBlur) {
        if (!input || !hint) return;
        const v = input.value.trim();
        if (!v || isEmailOk(v) || (!onBlur && !v.includes("@"))) {
            hint.textContent = "";
            return;
        }
        if (!v.includes("@")) {
            hint.textContent = "Add @ and your email provider, e.g. @gmail.com.";
        } else if (v.split("@")[0].length < 6) {
            hint.textContent = "Use at least 6 characters before the @.";
        } else {
            hint.textContent = "Check the part after the @ (example: gmail.com).";
        }
    }

    // ---------- Quick email buttons (@, @gmail.com, .com) ----------
    document.addEventListener("click", (e) => {
        const btn = e.target.closest(".quick-email-btn");
        if (!btn) return;

        const input = $(btn.dataset.target);
        if (!input) return;

        const insert = btn.dataset.insert || "";
        let value = input.value.trim();

        if (insert === "@") {
            if (value.includes("@")) { input.focus(); return; }
            value += "@";
        } else if (insert === "@gmail.com") {
            value = value.split("@")[0] + "@gmail.com";
        } else if (insert === ".com") {
            if (!value.includes("@") || value.endsWith("@") || value.toLowerCase().endsWith(".com")) {
                input.focus();
                return;
            }
            value += ".com";
        } else {
            value += insert;
        }

        input.value = value;
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.focus();
        try { input.setSelectionRange(value.length, value.length); } catch (err) {}
    });

    // ---------- Tab switching ----------
    const tabPaypal = $("tab-paypal");
    const tabUpi = $("tab-upi");
    const panelPaypal = $("panel-paypal");
    const panelUpi = $("panel-upi");

    tabPaypal.addEventListener("click", () => {
        tabPaypal.classList.add("active");
        tabUpi.classList.remove("active");
        panelPaypal.classList.remove("hidden");
        panelUpi.classList.add("hidden");
    });

    tabUpi.addEventListener("click", () => {
        tabUpi.classList.add("active");
        tabPaypal.classList.remove("active");
        panelUpi.classList.remove("hidden");
        panelPaypal.classList.add("hidden");
    });

    // Country calling codes (used only to show the country name under the number box).
    const CALLING_CODES = {
        "1": "United States / Canada", "7": "Russia / Kazakhstan",
        "20": "Egypt", "27": "South Africa", "30": "Greece", "31": "Netherlands", "32": "Belgium",
        "33": "France", "34": "Spain", "36": "Hungary", "39": "Italy", "40": "Romania",
        "41": "Switzerland", "43": "Austria", "44": "United Kingdom", "45": "Denmark", "46": "Sweden",
        "47": "Norway", "48": "Poland", "49": "Germany", "51": "Peru", "52": "Mexico", "53": "Cuba",
        "54": "Argentina", "55": "Brazil", "56": "Chile", "57": "Colombia", "58": "Venezuela",
        "60": "Malaysia", "61": "Australia", "62": "Indonesia", "63": "Philippines", "64": "New Zealand",
        "65": "Singapore", "66": "Thailand", "81": "Japan", "82": "South Korea", "84": "Vietnam",
        "86": "China", "90": "Turkey", "91": "India", "92": "Pakistan", "93": "Afghanistan",
        "94": "Sri Lanka", "95": "Myanmar", "98": "Iran",
        "211": "South Sudan", "212": "Morocco", "213": "Algeria", "216": "Tunisia", "218": "Libya",
        "220": "Gambia", "221": "Senegal", "222": "Mauritania", "223": "Mali", "224": "Guinea",
        "225": "Ivory Coast", "226": "Burkina Faso", "227": "Niger", "228": "Togo", "229": "Benin",
        "230": "Mauritius", "231": "Liberia", "232": "Sierra Leone", "233": "Ghana", "234": "Nigeria",
        "235": "Chad", "236": "Central African Republic", "237": "Cameroon", "238": "Cape Verde",
        "239": "Sao Tome and Principe", "240": "Equatorial Guinea", "241": "Gabon",
        "242": "Republic of the Congo", "243": "DR Congo", "244": "Angola", "245": "Guinea-Bissau",
        "246": "Diego Garcia", "247": "Ascension Island", "248": "Seychelles", "249": "Sudan",
        "250": "Rwanda", "251": "Ethiopia", "252": "Somalia", "253": "Djibouti", "254": "Kenya",
        "255": "Tanzania", "256": "Uganda", "257": "Burundi", "258": "Mozambique", "260": "Zambia",
        "261": "Madagascar", "262": "Reunion / Mayotte", "263": "Zimbabwe", "264": "Namibia",
        "265": "Malawi", "266": "Lesotho", "267": "Botswana", "268": "Eswatini", "269": "Comoros",
        "290": "Saint Helena", "291": "Eritrea", "297": "Aruba", "298": "Faroe Islands", "299": "Greenland",
        "350": "Gibraltar", "351": "Portugal", "352": "Luxembourg", "353": "Ireland", "354": "Iceland",
        "355": "Albania", "356": "Malta", "357": "Cyprus", "358": "Finland", "359": "Bulgaria",
        "370": "Lithuania", "371": "Latvia", "372": "Estonia", "373": "Moldova", "374": "Armenia",
        "375": "Belarus", "376": "Andorra", "377": "Monaco", "378": "San Marino", "380": "Ukraine",
        "381": "Serbia", "382": "Montenegro", "383": "Kosovo", "385": "Croatia", "386": "Slovenia",
        "387": "Bosnia and Herzegovina", "389": "North Macedonia", "420": "Czech Republic",
        "421": "Slovakia", "423": "Liechtenstein",
        "500": "Falkland Islands", "501": "Belize", "502": "Guatemala", "503": "El Salvador",
        "504": "Honduras", "505": "Nicaragua", "506": "Costa Rica", "507": "Panama",
        "508": "Saint Pierre and Miquelon", "509": "Haiti", "590": "Guadeloupe", "591": "Bolivia",
        "592": "Guyana", "593": "Ecuador", "594": "French Guiana", "595": "Paraguay", "596": "Martinique",
        "597": "Suriname", "598": "Uruguay", "599": "Curacao / Caribbean Netherlands",
        "670": "Timor-Leste", "672": "Australian External Territories", "673": "Brunei", "674": "Nauru",
        "675": "Papua New Guinea", "676": "Tonga", "677": "Solomon Islands", "678": "Vanuatu",
        "679": "Fiji", "680": "Palau", "681": "Wallis and Futuna", "682": "Cook Islands", "683": "Niue",
        "685": "Samoa", "686": "Kiribati", "687": "New Caledonia", "688": "Tuvalu",
        "689": "French Polynesia", "690": "Tokelau", "691": "Micronesia", "692": "Marshall Islands",
        "850": "North Korea", "852": "Hong Kong", "853": "Macau", "855": "Cambodia", "856": "Laos",
        "880": "Bangladesh", "886": "Taiwan",
        "960": "Maldives", "961": "Lebanon", "962": "Jordan", "963": "Syria", "964": "Iraq",
        "965": "Kuwait", "966": "Saudi Arabia", "967": "Yemen", "968": "Oman", "970": "Palestine",
        "971": "United Arab Emirates", "972": "Israel", "973": "Bahrain", "974": "Qatar", "975": "Bhutan",
        "976": "Mongolia", "977": "Nepal", "992": "Tajikistan", "993": "Turkmenistan",
        "994": "Azerbaijan", "995": "Georgia", "996": "Kyrgyzstan", "998": "Uzbekistan"
    };

    // Looks at what was typed and says what to show and whether it is acceptable.
    function describePhone(raw) {
        const text = raw.trim();

        if (!text) {
            return { hasValue: false, valid: true, country: "", tone: "hint",
                     message: "Optional. Start with your country code, e.g. +91 or +1." };
        }
        if (text.charAt(0) !== "+") {
            return { hasValue: true, valid: false, country: "", tone: "warn",
                     message: "Start with + and your country code, e.g. +91 98765 43210." };
        }

        const digits = text.replace(/\D/g, "");
        if (!digits) {
            return { hasValue: true, valid: false, country: "", tone: "hint",
                     message: "Type your country code after the +." };
        }

        // Calling codes never overlap, so the first match is the right one.
        let code = "";
        for (let n = 1; n <= 3 && n <= digits.length; n++) {
            if (CALLING_CODES[digits.slice(0, n)]) { code = digits.slice(0, n); break; }
        }

        if (!code) {
            if (digits.length < 3) {
                return { hasValue: true, valid: false, country: "", tone: "hint",
                         message: "Keep typing the country code..." };
            }
            return { hasValue: true, valid: false, country: "", tone: "warn",
                     message: "Country code not recognised." };
        }

        const country = CALLING_CODES[code];
        if (digits.length < 8) {
            return { hasValue: true, valid: false, country, tone: "warn",
                     message: `${country} · number looks too short` };
        }
        if (digits.length > 15) {
            return { hasValue: true, valid: false, country, tone: "warn",
                     message: `${country} · number is too long` };
        }
        return { hasValue: true, valid: true, country, tone: "ok", message: `${country} ✓` };
    }

    // One optional number field (with country message and WhatsApp box) for a form.
    function makePhoneField(form, input, msg, box, onChange) {
        if (!input || !form) {
            return { refresh() {}, isAcceptable() { return true; }, details() { return {}; } };
        }

        function refresh() {
            const info = describePhone(input.value);
            const usable = info.hasValue && info.valid;

            if (msg) {
                msg.textContent = info.message;
                msg.className = `phone-msg phone-msg--${info.tone}`;
            }
            if (box) {
                box.disabled = !usable;
                if (!usable) box.checked = false;
            }
            ensureHidden(form, "country", usable ? info.country : "");
            ensureHidden(form, "whatsapp_ok", box && box.checked ? "Yes" : "No");
            return info;
        }

        input.addEventListener("input", () => {
            // Allow only digits, spaces, dashes, brackets, and a + at the very start.
            let v = input.value.replace(/[^\d+\s\-()]/g, "");
            v = v.replace(/(?!^)\+/g, "");
            input.value = v.slice(0, 22);
            refresh();
            if (onChange) onChange();
        });

        if (box) {
            box.addEventListener("change", () => {
                refresh();
                if (onChange) onChange();
            });
        }

        return {
            refresh,
            isAcceptable() {
                const info = describePhone(input.value);
                return !info.hasValue || info.valid;
            },
            details() {
                const info = describePhone(input.value);
                const usable = info.hasValue && info.valid;
                const whatsapp = box && box.checked ? "Yes" : "No";
                return usable
                    ? { contact_number: input.value.trim(), country: info.country, whatsapp_ok: whatsapp }
                    : { whatsapp_ok: "No" };
            }
        };
    }

    // ---------- PayPal (USD) ----------
    const usdDisplay = $("usd-display");
    const usdCustom = $("usd-custom");
    const usdPills = document.querySelectorAll(".usd-pill");
    const paypalBtn = $("paypal-pay-btn");
    const paypalForm = $("paypal-form");
    const ppName = $("pp-name");
    const ppEmail = $("pp-email");
    const ppEmailHint = $("pp-email-hint");
    const ppPhone = makePhoneField(paypalForm, $("pp-phone"), $("pp-phone-msg"), $("pp-whatsapp"), () => {
        hidePaypalSuccess();
        validatePaypalForm();
    });
    const paypalSuccess = $("paypal-success");
    const paypalSuccessText = $("paypal-success-text");
    const paypalReopen = $("paypal-reopen");

    function hidePaypalSuccess() {
        if (paypalSuccess) paypalSuccess.classList.add("hidden");
    }

    function showPaypalSuccess(sent, url) {
        if (!paypalSuccess) return;
        if (paypalSuccessText) {
            paypalSuccessText.textContent = sent
                ? "Your details were sent. PayPal should have opened in a new tab."
                : "PayPal should have opened in a new tab. We could not send your details this time, but your payment is not affected.";
        }
        if (paypalReopen) paypalReopen.href = url;
        paypalSuccess.classList.remove("hidden");
    }

    // Old markup used a plain link; new markup uses a submit button inside a form.
    const legacyPaypal = paypalBtn && paypalBtn.tagName === "A";
    let usdAmount = 0;

    function validatePaypalForm() {
        if (!paypalBtn || legacyPaypal || !paypalForm) return;
        const nameOk = ppName && ppName.value.trim().length >= 2;
        const emailOk = ppEmail && isEmailOk(ppEmail.value);
        const allValid = usdAmount > 0 && nameOk && emailOk && ppPhone.isAcceptable();

        paypalBtn.disabled = !allValid;
        paypalBtn.classList.toggle("disabled", !allValid);
        paypalBtn.classList.toggle("active-btn", allValid);
    }

    function updateUsd(amount) {
        const val = Math.max(0, Number(amount) || 0);
        usdAmount = val;
        usdDisplay.textContent = `$${val}`;
        hidePaypalSuccess();

        if (legacyPaypal) {
            if (val > 0) {
                paypalBtn.href = `https://paypal.me/${PAYPAL_USERNAME}/${val}USD`;
                paypalBtn.classList.remove("disabled");
                paypalBtn.classList.add("active-btn");
            } else {
                paypalBtn.href = "#";
                paypalBtn.classList.add("disabled");
                paypalBtn.classList.remove("active-btn");
            }
            return;
        }

        if (paypalForm) {
            ensureHidden(paypalForm, "amount_usd", String(val));
            ensureHidden(
                paypalForm,
                "subject",
                val > 0 ? `New Developer Support (PayPal started) $${val}` : "New Developer Support (PayPal started)"
            );
        }
        validatePaypalForm();
    }

    usdPills.forEach(pill => {
        pill.addEventListener("click", () => {
            usdPills.forEach(p => p.classList.remove("selected"));
            pill.classList.add("selected");
            usdCustom.value = pill.dataset.amount;
            updateUsd(pill.dataset.amount);
        });
    });

    usdCustom.addEventListener("input", () => {
        usdPills.forEach(p => p.classList.remove("selected"));
        updateUsd(usdCustom.value);
    });

    if (paypalForm && !legacyPaypal) {
        ensureHidden(paypalForm, "from_name", SENDER_NAME);

        if (ppName) ppName.addEventListener("input", () => {
            hidePaypalSuccess();
            validatePaypalForm();
        });
        if (ppEmail) {
            ppEmail.addEventListener("input", () => {
                hidePaypalSuccess();
                updateEmailHint(ppEmail, ppEmailHint, false);
                validatePaypalForm();
            });
            ppEmail.addEventListener("blur", () => updateEmailHint(ppEmail, ppEmailHint, true));
        }

        paypalForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            if (paypalBtn.disabled) return;

            const payUrl = `https://paypal.me/${PAYPAL_USERNAME}/${usdAmount}USD`;
            const originalText = paypalBtn.textContent;

            // Open the tab right away so the browser doesn't block it as a popup.
            const popup = window.open("", "_blank");

            paypalBtn.disabled = true;
            paypalBtn.textContent = "Opening PayPal...";

            const payload = {
                access_key: ensureHidden(paypalForm, "access_key").value ||
                    (document.querySelector('input[name="access_key"]') || {}).value,
                subject: ensureHidden(paypalForm, "subject").value,
                from_name: SENDER_NAME,
                name: ppName.value.trim(),
                email: ppEmail.value.trim(),
                amount_usd: String(usdAmount)
            };
            Object.assign(payload, ppPhone.details());

            // Send the details, but never keep the visitor waiting more than 3 seconds,
            // and open PayPal even if the message could not be sent.
            let sent = false;
            try {
                const response = await Promise.race([
                    fetch(FORM_ENDPOINT, {
                        method: "POST",
                        headers: { "Content-Type": "application/json", "Accept": "application/json" },
                        body: JSON.stringify(payload)
                    }),
                    new Promise(resolve => setTimeout(resolve, 3000))
                ]);
                sent = !!(response && response.ok);
            } catch (err) {}

            if (popup) {
                try { popup.opener = null; } catch (err) {}
                popup.location.href = payUrl;
            } else {
                window.location.href = payUrl;
            }

            showPaypalSuccess(sent, payUrl);

            setTimeout(() => {
                paypalBtn.textContent = originalText;
                validatePaypalForm();
            }, 1500);
        });
    }

    // ---------- UPI (INR) ----------
    const inrDisplay = $("inr-display");
    const inrCustom = $("inr-custom");
    const inrPills = document.querySelectorAll(".inr-pill");
    const formInrAmount = $("form-inr-amount");
    const upiEmailInput = $("upi-email-input");
    const upiEmailHint = $("upi-email-hint");
    const upiRefInput = $("upi-ref-input");
    const upiSubmitBtn = $("upi-submit-btn");
    const upiForm = document.querySelector(".upi-form");

    // Optional contact number + WhatsApp checkbox
    const phoneInput = $("upi-phone");
    const phoneMsg = $("upi-phone-msg");
    const whatsappBox = $("upi-whatsapp");
    const upiPhone = makePhoneField(upiForm, phoneInput, phoneMsg, whatsappBox, validateUpiForm);


    function updateUpiSubject() {
        if (!upiForm) return;
        const amount = Number(formInrAmount.value) || 0;
        ensureHidden(
            upiForm,
            "subject",
            amount > 0 ? `New Developer Support (UPI) ₹${amount}` : "New Developer Support (UPI)"
        );
    }

    function validateUpiForm() {
        const amountValid = Number(formInrAmount.value) > 0;
        const emailValid = isEmailOk(upiEmailInput.value);
        const refValid = /^\d{12}$/.test(upiRefInput.value);
        const phoneValid = upiPhone.isAcceptable();
        const allValid = amountValid && emailValid && refValid && phoneValid;

        upiSubmitBtn.disabled = !allValid;
        upiSubmitBtn.classList.toggle("disabled", !allValid);
        upiSubmitBtn.classList.toggle("active-btn", allValid);
    }

    function updateInr(amount) {
        const val = Math.max(0, Number(amount) || 0);
        inrDisplay.textContent = `₹${val}`;
        formInrAmount.value = val;
        updateUpiSubject();
        validateUpiForm();
    }

    inrPills.forEach(pill => {
        pill.addEventListener("click", () => {
            inrPills.forEach(p => p.classList.remove("selected"));
            pill.classList.add("selected");
            inrCustom.value = pill.dataset.amount;
            updateInr(pill.dataset.amount);
        });
    });

    inrCustom.addEventListener("input", () => {
        inrPills.forEach(p => p.classList.remove("selected"));
        updateInr(inrCustom.value);
    });

    upiEmailInput.addEventListener("input", () => {
        updateEmailHint(upiEmailInput, upiEmailHint, false);
        validateUpiForm();
    });
    upiEmailInput.addEventListener("blur", () => updateEmailHint(upiEmailInput, upiEmailHint, true));

    upiRefInput.addEventListener("input", () => {
        upiRefInput.value = upiRefInput.value.replace(/\D/g, "").slice(0, 12);
        validateUpiForm();
    });

    if (upiForm) {
        ensureHidden(upiForm, "from_name", SENDER_NAME);

        upiForm.addEventListener("submit", () => {
            upiPhone.refresh();
            updateUpiSubject();
            // Leave the number and country out of the email when no number was entered.
            if (phoneInput && !phoneInput.value.trim()) {
                phoneInput.disabled = true;
                ensureHidden(upiForm, "country").disabled = true;
            }
        });

        // If the visitor comes back with the Back button, switch the fields on again.
        window.addEventListener("pageshow", () => {
            if (phoneInput) phoneInput.disabled = false;
            const countryField = upiForm.querySelector('input[name="country"]');
            if (countryField) countryField.disabled = false;
            upiPhone.refresh();
        });
    }

    // ---------- Copy UPI ID button ----------
    const copyBtn = $("copy-upi-btn");
    const upiIdText = $("upi-id-text").textContent;

    copyBtn.addEventListener("click", () => {
        navigator.clipboard.writeText(upiIdText).then(() => {
            copyBtn.textContent = "COPIED!";
            setTimeout(() => {
                copyBtn.textContent = "COPY ID";
            }, 2000);
        });
    });

    // ---------- Initial state ----------
    upiPhone.refresh();
    ppPhone.refresh();
    updateUpiSubject();
    updateUsd(0);
    validateUpiForm();
});