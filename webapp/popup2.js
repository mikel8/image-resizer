let resizeCount = 0;
let originalImage = null; // Store the original image
let originalFile = null;  // Store the original file object
let batchFiles = [];
let batchResults = [];
let batchCancelled = false;
// Narrow bridge for the local-only canvas editor. The source file never leaves the extension.
window.__imageResizerGetOriginalFile = () => originalFile;
chrome.storage?.sync?.get(['isPro'], (result) => { window.__imageResizerIsPro = result?.isPro === true; });

const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput');
const batchArea = document.getElementById('batchArea');
const singleImageModeBtn = document.getElementById('singleImageModeBtn');
const bulkModeBtn = document.getElementById('bulkModeBtn');
const batchAnotherButton = document.getElementById('batchAnotherButton');
const controlsArea = document.getElementById('controlsArea');
const postResizeArea = document.getElementById('postResizeArea');
const widthInput = document.getElementById('widthInput');
const heightInput = document.getElementById('heightInput');
const lockRatioCheckbox = document.getElementById('lockRatio');
const fileNameDisplay = document.getElementById('fileName');
const changeImgBtn = document.getElementById('changeImgBtn');

const paywallModal = document.getElementById('paywallModal');
const paywallModalClose = document.getElementById('paywallModalClose');
const restoreModal = document.getElementById('restoreModal');
const restoreEmailInput = document.getElementById('restoreEmailInput');
const restoreSubmitBtn = document.getElementById('restoreSubmitBtn');
const restoreModalFeedback = document.getElementById('restoreModalFeedback');
const restoreModalClose = document.getElementById('restoreModalClose');
const headerRestoreBtn = document.getElementById('headerRestoreBtn');
const settingsBtn = document.getElementById('settingsBtn');
const settingsOverlay = document.getElementById('settingsOverlay');
const settingsRestoreBtn = document.getElementById('settingsRestoreBtn');
const settingsRequestFeatureBtn = document.getElementById('settingsRequestFeatureBtn');
const settingsCloseBtn = document.getElementById('settingsCloseBtn');
const settingsVersion = document.getElementById('settingsVersion');
const manageSubscriptionBtn = document.getElementById('manageSubscriptionBtn');
const appRoot = document.getElementById('appRoot');
const featureRequestModal = document.getElementById('featureRequestModal');
const featureRequestInput = document.getElementById('featureRequestInput');
const featureRequestSubmitBtn = document.getElementById('featureRequestSubmitBtn');
const featureRequestFeedback = document.getElementById('featureRequestFeedback');
const featureRequestModalClose = document.getElementById('featureRequestModalClose');

const ENTITLEMENT_URL =
    'https://hqcklghtagnlihrccyqo.supabase.co/functions/v1/check-entitlement';
const BILLING_PORTAL_URL =
    'https://hqcklghtagnlihrccyqo.supabase.co/functions/v1/create-billing-portal-session';
const BILLING_PORTAL_MISSING_EMAIL =
    "Please click Restore first, then try Manage Subscription again.";
const BILLING_PORTAL_ERROR =
    "We couldn't open billing management. Try Restore Purchase first or contact support.";
const PRODUCT_KEY = 'image_resizer_pro';
const ANALYTICS_PRODUCT = 'ImageResizer';
const ANALYTICS_APP_KEY = 'image_resizer_pro';

function trackAnalytics(event, properties) {
    if (typeof globalThis.imageResizerAnalytics !== 'undefined') {
        globalThis.imageResizerAnalytics.track(event, properties);
    }
}

function identifyAnalyticsUser(email) {
    if (
        typeof globalThis.imageResizerAnalytics !== 'undefined' &&
        typeof globalThis.imageResizerAnalytics.identifyUser === 'function'
    ) {
        globalThis.imageResizerAnalytics.identifyUser(email);
    }
}

function extensionVersion() {
    try {
        return chrome.runtime.getManifest().version;
    } catch {
        return 'unknown';
    }
}

async function startCheckout(plan, action, email) {
    const analytics = globalThis.imageResizerAnalytics;
    const checkoutReferenceId =
        analytics && typeof analytics.createCheckoutReferenceId === 'function'
            ? analytics.createCheckoutReferenceId()
            : crypto.randomUUID();
    const posthogDistinctId =
        analytics && typeof analytics.getDistinctIdAsync === 'function'
            ? await analytics.getDistinctIdAsync()
            : null;
    const installId =
        analytics && typeof analytics.getInstallIdAsync === 'function'
            ? await analytics.getInstallIdAsync()
            : null;

    const checkoutMetadata = {
        plan,
        checkout_reference_id: checkoutReferenceId,
        posthog_distinct_id: posthogDistinctId,
        extension_version: extensionVersion(),
        install_id: installId,
        app_key: ANALYTICS_APP_KEY,
        product: ANALYTICS_PRODUCT,
        platform: 'web',
        surface: 'github_pages',
    };
    if (email) checkoutMetadata.email = email;

    if (typeof trackMonetizationEvent === 'function') {
        trackMonetizationEvent('checkout_started', checkoutMetadata);
    }
    trackAnalytics('upgrade_clicked', {
        plan,
        action,
        checkout_reference_id: checkoutReferenceId,
    });
    openStripeCheckoutUrl(plan, email, checkoutReferenceId);
}

/** Stripe Payment Link URL per plan — create three links in Stripe Dashboard and paste each here. */
const PAYMENT_LINK_BY_PLAN = {
    monthly: 'https://buy.stripe.com/bJe9AUf3e6YEeJgaYn3wQ0J',
    yearly: 'https://buy.stripe.com/6oU4gA8EQ96MdFc1nN3wQ0K',
    lifetime: 'https://buy.stripe.com/14AcN6f3efva44C5E33wQ0L',
};

function showPaywall() {
    if (!paywallModal) return;
    resetCheckoutEmailCapture();
    paywallModal.classList.remove('hidden');
    if (typeof trackMonetizationEvent === 'function') {
        trackMonetizationEvent('paywall_viewed');
    }
    trackAnalytics('paywall_viewed');
}

const USER_EMAIL_STORAGE_KEY = 'userEmail';
let checkoutSelectedPlan = null;
let checkoutEmailCaptureEl = null;
let checkoutEmailInputEl = null;
let checkoutSavedEmailPrefill = '';

function injectCheckoutEmailCaptureStyles() {
    if (document.getElementById('paywall-checkout-email-styles')) return;
    const style = document.createElement('style');
    style.id = 'paywall-checkout-email-styles';
    style.textContent = `
      .paywall-plan-btn.is-selected { border-color: #22c55e; }
      .paywall-plan-selected-mark { margin-right: 6px; font-weight: 700; color: #22c55e; }
      .paywall-checkout-email { display: flex; flex-direction: column; gap: 6px; margin: 10px 0 4px; }
      .paywall-checkout-email[hidden] { display: none !important; }
      .paywall-checkout-email-input { width: 100%; box-sizing: border-box; padding: 8px 10px; border: 1px solid #e5e7eb; border-radius: 8px; font: inherit; }
      .paywall-checkout-email-input:focus { outline: none; border-color: #ff4f00; box-shadow: 0 0 0 2px rgba(255, 79, 0, 0.2); }
      .paywall-checkout-email-hint { margin: 0; font-size: 11px; color: #6b7280; }
      .paywall-checkout-continue-btn { width: 100%; padding: 10px 12px; border: none; border-radius: 8px; background: #ff4f00; color: #fff; font-weight: 600; cursor: pointer; font: inherit; }
      .paywall-checkout-skip-btn { background: none; border: none; color: #6b7280; font-size: 12px; cursor: pointer; text-decoration: underline; align-self: center; padding: 4px; font: inherit; }
    `;
    document.head.appendChild(style);
}

function resetCheckoutEmailCapture() {
    checkoutSelectedPlan = null;
    if (checkoutEmailCaptureEl) checkoutEmailCaptureEl.hidden = true;
    document.querySelectorAll('.paywall-plan-btn.is-selected').forEach((btn) => {
        btn.classList.remove('is-selected');
        btn.querySelector('.paywall-plan-selected-mark')?.remove();
    });
}

function ensureCheckoutEmailCaptureUI(plansContainer) {
    if (checkoutEmailCaptureEl) return checkoutEmailInputEl;
    checkoutEmailCaptureEl = document.createElement('div');
    checkoutEmailCaptureEl.className = 'paywall-checkout-email';
    checkoutEmailCaptureEl.hidden = true;

    checkoutEmailInputEl = document.createElement('input');
    checkoutEmailInputEl.type = 'email';
    checkoutEmailInputEl.className = 'paywall-checkout-email-input';
    checkoutEmailInputEl.placeholder = 'your@email.com';
    checkoutEmailInputEl.autocomplete = 'email';
    if (checkoutSavedEmailPrefill) checkoutEmailInputEl.value = checkoutSavedEmailPrefill;

    const hint = document.createElement('p');
    hint.className = 'paywall-checkout-email-hint';
    hint.textContent = 'For your receipt and account access';

    const continueBtn = document.createElement('button');
    continueBtn.type = 'button';
    continueBtn.className = 'paywall-checkout-continue-btn';
    continueBtn.textContent = 'Continue to checkout →';

    const skipBtn = document.createElement('button');
    skipBtn.type = 'button';
    skipBtn.className = 'paywall-checkout-skip-btn';
    skipBtn.textContent = 'Skip';

    continueBtn.addEventListener('click', onCheckoutEmailContinue);
    skipBtn.addEventListener('click', onCheckoutEmailSkip);
    checkoutEmailInputEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            onCheckoutEmailContinue();
        }
    });

    checkoutEmailCaptureEl.append(checkoutEmailInputEl, hint, continueBtn, skipBtn);
    plansContainer.insertAdjacentElement('afterend', checkoutEmailCaptureEl);
    return checkoutEmailInputEl;
}

function onPaywallPlanSelected(plan, planBtn) {
    checkoutSelectedPlan = plan;
    const plansContainer = planBtn.closest('.paywall-plans');
    if (!plansContainer) return;

    plansContainer.querySelectorAll('.paywall-plan-btn').forEach((btn) => {
        btn.classList.remove('is-selected');
        btn.querySelector('.paywall-plan-selected-mark')?.remove();
    });
    planBtn.classList.add('is-selected');
    if (!planBtn.querySelector('.paywall-plan-selected-mark')) {
        const mark = document.createElement('span');
        mark.className = 'paywall-plan-selected-mark';
        mark.setAttribute('aria-hidden', 'true');
        mark.textContent = '✓';
        planBtn.insertBefore(mark, planBtn.firstChild);
    }

    const input = ensureCheckoutEmailCaptureUI(plansContainer);
    checkoutEmailCaptureEl.hidden = false;
    if (!input.value && checkoutSavedEmailPrefill) input.value = checkoutSavedEmailPrefill;
    setTimeout(() => input.focus(), 50);
}

function openStripeCheckoutUrl(plan, email, checkoutReferenceId) {
    const url = PAYMENT_LINK_BY_PLAN[plan];
    if (!url) return;
    const sep = url.includes('?') ? '&' : '?';
    const ref =
        checkoutReferenceId ||
        (typeof crypto !== 'undefined' && crypto.randomUUID
            ? crypto.randomUUID()
            : APP_NAME + '_' + plan);
    let taggedUrl = url + sep + 'client_reference_id=' + encodeURIComponent(ref);
    const normalized = normalizeEmail(email);
    if (normalized) {
        taggedUrl += '&prefilled_email=' + encodeURIComponent(normalized);
    }
    window.open(taggedUrl, '_blank', 'noopener,noreferrer');
}

function onCheckoutEmailContinue() {
    const plan = checkoutSelectedPlan;
    if (!plan) return;
    const email = normalizeEmail(checkoutEmailInputEl && checkoutEmailInputEl.value);
    if (!email) {
        checkoutEmailInputEl?.focus();
        return;
    }
    chrome.storage.sync.set({ [USER_EMAIL_STORAGE_KEY]: email });
    identifyAnalyticsUser(email);
    startCheckout(plan, 'continue', email);
}

function onCheckoutEmailSkip() {
    const plan = checkoutSelectedPlan;
    if (!plan) return;
    startCheckout(plan, 'skip', null);
}

injectCheckoutEmailCaptureStyles();
chrome.storage.sync.get([USER_EMAIL_STORAGE_KEY], (r) => {
    checkoutSavedEmailPrefill = normalizeEmail(r[USER_EMAIL_STORAGE_KEY]);
    if (checkoutEmailInputEl && checkoutSavedEmailPrefill) {
        checkoutEmailInputEl.value = checkoutSavedEmailPrefill;
    }
});

// ----- Event Listeners ----- //

document.getElementById('subscribeButton').addEventListener('click', () => {
    showPaywall();
});

const shareBtn = document.querySelector('.share-btn');
if (shareBtn) shareBtn.addEventListener('click', function () {
    const shareData = {
        title: 'Image Resizer - Easy Image Editor for Web',
        text: 'Check out this awesome Chrome extension for resizing images fast!',
        url: 'https://chromewebstore.google.com/detail/image-resizer-extension/pjfbjgmjonkfdjkgplflnaeojcjeoimn',
    };

    if (navigator.share) {
        navigator.share(shareData)
            .then(() => console.log('Successful share'))
            .catch((error) => console.log('Error sharing:', error));
    } else {
        // Fallback
        window.open(shareData.url, '_blank');
    }
});

// Drag & Drop Logic
dropZone.addEventListener('click', () => fileInput.click());

dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('dragover');
});

dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('dragover');
});

dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        handleFileSelection(e.dataTransfer.files);
    }
});

fileInput.addEventListener('change', (e) => {
    if (e.target.files && e.target.files.length > 0) {
        handleFileSelection(e.target.files);
    }
});

function handleFileSelection(files) {
    const selected = Array.from(files || []);
    if (selected.length > 1) return handleBatchSelect(selected);
    if (selected.length === 1) handleFileSelect(selected[0]);
}

function handleBatchSelect(files) {
    const supported = files.filter((file) => /^image\/(png|jpeg|webp|gif|bmp|avif|svg\+xml)$/i.test(file.type));
    const rejected = files.length - supported.length;
    const isPro = Boolean(window.__imageResizerIsPro);
    const limit = isPro ? 100 : 3;
    batchFiles = supported.slice(0, limit);
    batchResults = [];
    batchArea.classList.remove('hidden');
    controlsArea.classList.add('hidden');
    dropZone.classList.add('hidden');
    document.getElementById('batchCount').textContent = `${batchFiles.length}/${limit} selected`;
    document.getElementById('batchFiles').innerHTML = batchFiles.map((f) => `<div class="batch-file"><span>${escapeHtml(f.name)}</span><small>${formatBytes(f.size)}</small></div>`).join('');
    document.getElementById('batchStatus').textContent = rejected ? `${rejected} unsupported file(s) skipped.` : '';
    if (supported.length > limit) {
        document.getElementById('batchStatus').textContent += ` Free accounts can process up to 3 images per batch, subject to your remaining allowance. Upgrade to Pro for batches up to 100 images.`;
        if (!isPro) trackAnalytics('batch_limit_encountered', { selected_count: supported.length, limit });
    }
    trackAnalytics('batch_started', { selected_count: selected.length });
}

function escapeHtml(value) { return String(value).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function formatBytes(bytes) { if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'; const units = ['B','KB','MB','GB']; const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1); return `${(bytes / 1024 ** i).toFixed(i ? 1 : 0)} ${units[i]}`; }

document.getElementById('batchCancelButton')?.addEventListener('click', () => { batchCancelled = true; document.getElementById('batchStatus').textContent = 'Cancelling…'; });
document.getElementById('batchProcessButton')?.addEventListener('click', processBatch);
document.getElementById('batchZipButton')?.addEventListener('click', () => downloadZip(batchResults.filter(Boolean)));

function resetBatchWorkspace() {
    batchCancelled = false;
    batchFiles = [];
    batchResults = [];
    if (fileInput) fileInput.value = '';
    const files = document.getElementById('batchFiles'); if (files) files.innerHTML = '';
    const status = document.getElementById('batchStatus'); if (status) status.textContent = '';
    const count = document.getElementById('batchCount'); if (count) count.textContent = '';
    const progress = document.getElementById('batchProgress'); if (progress) { progress.value = 0; progress.hidden = true; }
    const zip = document.getElementById('batchZipButton'); if (zip) zip.hidden = true;
    if (batchAnotherButton) batchAnotherButton.hidden = true;
}

function setOperationMode(mode) {
    const bulk = mode === 'bulk';
    if (bulkModeBtn) bulkModeBtn.classList.toggle('is-active', bulk);
    if (singleImageModeBtn) singleImageModeBtn.classList.toggle('is-active', !bulk);
    if (batchArea) batchArea.classList.toggle('hidden', !bulk);
    if (!bulk) resetBatchWorkspace();
    if (dropZone) dropZone.classList.remove('hidden');
}

singleImageModeBtn?.addEventListener('click', () => setOperationMode('single'));
bulkModeBtn?.addEventListener('click', () => setOperationMode('bulk'));
batchAnotherButton?.addEventListener('click', () => { resetBatchWorkspace(); setOperationMode('bulk'); });

async function processBatch() {
    if (!batchFiles.length) return;
    const allowance = await new Promise((resolve) => chrome.storage.sync.get(['resizeCount', 'isPro'], resolve));
    const isPro = allowance.isPro === true;
    const used = Number(allowance.resizeCount) || 0;
    const remaining = isPro ? 100 : Math.max(0, 3 - used);
    if (!isPro && remaining === 0) { showPaywall(); return; }
    const workFiles = batchFiles.slice(0, remaining);
    batchCancelled = false; batchResults = [];
    const progress = document.getElementById('batchProgress'); const status = document.getElementById('batchStatus');
    const processBtn = document.getElementById('batchProcessButton'); const cancelBtn = document.getElementById('batchCancelButton');
    progress.hidden = false; progress.value = 0; processBtn.disabled = true; cancelBtn.hidden = false;
    let failed = 0;
    for (let i = 0; i < workFiles.length; i++) {
        if (batchCancelled) break;
        const file = workFiles[i]; status.textContent = `Compressing ${i + 1} of ${workFiles.length}: ${file.name}`;
        try { const format = document.getElementById('batchFormatSelect').value; const blob = await resizeImageAsync(file, format, 0.9); const base = `${file.name.replace(/\.[^.]+$/, '')}_compressed`; const used = new Set(batchResults.filter(Boolean).map((r) => r.name)); let name = `${base}.${extensionFor(format)}`; let suffix = 2; while (used.has(name)) name = `${base}_${suffix++}.${extensionFor(format)}`; batchResults.push({ file, blob, name }); }
        catch (error) { failed++; batchResults.push(null); }
        progress.value = (i + 1) / workFiles.length;
    }
    const successful = batchResults.filter(Boolean).length;
    if (!isPro && successful) await new Promise((resolve) => chrome.storage.sync.set({ resizeCount: used + successful }, resolve));
    cancelBtn.hidden = true; processBtn.disabled = false;
    const complete = batchResults.filter(Boolean); const savings = workFiles.reduce((n, f) => n + f.size, 0) - complete.reduce((n, r) => n + r.blob.size, 0); const savingsText = savings > 0 ? `Saved ${formatBytes(savings)}` : savings < 0 ? `Output increased by ${formatBytes(Math.abs(savings))}` : 'No size change'; status.textContent = batchCancelled ? `Cancelled after ${complete.length} image(s).` : `Completed ${complete.length}; ${failed} failed. ${savingsText}.`;
    if (!isPro && batchFiles.length > workFiles.length) status.textContent += ' Remaining files require Pro or another available allowance.';
    document.getElementById('batchZipButton').hidden = !complete.length;
    if (batchAnotherButton) batchAnotherButton.hidden = false;
    complete.forEach((result) => { const link = document.createElement('a'); link.href = URL.createObjectURL(result.blob); link.download = result.name; link.textContent = `Download ${result.name}`; link.className = 'batch-download'; document.getElementById('batchFiles').appendChild(link); });
    trackAnalytics(batchCancelled ? 'batch_cancelled' : failed ? 'batch_failed' : 'batch_completed', { count: complete.length, failed });
}

function extensionFor(format) { return format === 'image/jpeg' ? 'jpg' : format === 'image/webp' ? 'webp' : 'png'; }
function resizeImageAsync(file, format, quality) { return new Promise((resolve, reject) => { const img = new Image(); const url = URL.createObjectURL(file); img.onload = () => { const canvas = document.createElement('canvas'); canvas.width = img.naturalWidth; canvas.height = img.naturalHeight; canvas.getContext('2d').drawImage(img, 0, 0); canvas.toBlob((blob) => { URL.revokeObjectURL(url); blob ? resolve(blob) : reject(new Error('Encoding failed')); }, format, quality); }; img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Invalid image')); }; img.src = url; }); }

function downloadZip(results) {
    // ZIP store writer with CRC-32; avoids adding a dependency to the extension.
    const encoder = new TextEncoder(); const chunks = []; const central = []; let offset = 0;
    Promise.all(results.map(async (r) => ({ ...r, bytes: new Uint8Array(await r.blob.arrayBuffer()) }))).then((items) => {
        items.forEach((r) => { const name = encoder.encode(r.name); const crc = crc32(r.bytes); const local = new ArrayBuffer(30 + name.length + r.bytes.length); const v = new DataView(local); v.setUint32(0, 0x04034b50, true); v.setUint16(4, 20, true); v.setUint16(8, 0, true); v.setUint32(14, crc, true); v.setUint32(18, r.bytes.length, true); v.setUint32(22, r.bytes.length, true); v.setUint16(26, name.length, true); new Uint8Array(local, 30, name.length).set(name); new Uint8Array(local, 30 + name.length).set(r.bytes); chunks.push(new Uint8Array(local)); const c = new ArrayBuffer(46 + name.length); const cv = new DataView(c); cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint32(16, crc, true); cv.setUint32(20, r.bytes.length, true); cv.setUint32(24, r.bytes.length, true); cv.setUint16(28, name.length, true); cv.setUint32(42, offset, true); new Uint8Array(c, 46, name.length).set(name); central.push(new Uint8Array(c)); offset += local.byteLength; }); const centralStart = offset; central.forEach((c) => { chunks.push(c); offset += c.byteLength; }); const end = new ArrayBuffer(22); const ev = new DataView(end); ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, items.length, true); ev.setUint16(10, items.length, true); ev.setUint32(12, offset - centralStart, true); ev.setUint32(16, centralStart, true); chunks.push(new Uint8Array(end)); const blob = new Blob(chunks, { type: 'application/zip' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'compressed-images.zip'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); });
}
function crc32(bytes) { let crc = 0xffffffff; for (const byte of bytes) { crc ^= byte; for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1)); } return (crc ^ 0xffffffff) >>> 0; }

changeImgBtn.addEventListener('click', () => {
    resetUI();
    fileInput.click();
});

// Aspect Ratio Logic
widthInput.addEventListener('input', () => {
    if (!originalImage || !lockRatioCheckbox.checked) return;
    const ratio = originalImage.width / originalImage.height;
    const w = parseFloat(widthInput.value);
    if (!isNaN(w)) {
        heightInput.value = Math.round(w / ratio);
    }
});

heightInput.addEventListener('input', () => {
    if (!originalImage || !lockRatioCheckbox.checked) return;
    const ratio = originalImage.width / originalImage.height;
    const h = parseFloat(heightInput.value);
    if (!isNaN(h)) {
        widthInput.value = Math.round(h * ratio);
    }
});

lockRatioCheckbox.addEventListener('change', () => {
    if (lockRatioCheckbox.checked && originalImage) {
        const ratio = originalImage.width / originalImage.height;
        const w = parseFloat(widthInput.value);
        if (!isNaN(w)) {
            heightInput.value = Math.round(w / ratio);
        }
    }
});

// Main Resize Logic
document.getElementById('resizeButton').addEventListener('click', function () {
    if (!originalFile) {
        alert("Please select an image first.");
        return;
    }

    const maxWidth = parseInt(widthInput.value);
    const maxHeight = parseInt(heightInput.value);
    const format = document.getElementById('formatSelect').value;
    const downloadLink = document.getElementById('downloadLink');
    const resizedImageContainer = document.getElementById('resizedImageContainer');

    if (isNaN(maxWidth) || maxWidth <= 0 || isNaN(maxHeight) || maxHeight <= 0) {
        alert("Please enter valid positive numbers for width and height.");
        return;
    }

    // Check limits (using sync storage specifically to persist across installs if browser sync is on)
    chrome.storage.sync.get(['resizeCount', 'isPro'], (result) => {
        let count = result.resizeCount || 0;
        const isPro = result.isPro || false;

        console.log(`Current count: ${count}, isPro: ${isPro}`);

        if (!isPro && count >= 3) {
            showPaywall();
            return;
        }

        resizeImage(originalFile, maxWidth, maxHeight, function (resizedBlob) {
            // Create download trigger
            const url = URL.createObjectURL(resizedBlob);
            downloadLink.href = url;

            // Determine extension
            let ext = 'png';
            if (format === 'image/jpeg') ext = 'jpg';
            if (format === 'image/webp') ext = 'webp';

            // nice filename
            const originalName = originalFile.name.substring(0, originalFile.name.lastIndexOf('.')) || 'image';
            downloadLink.download = `${originalName}_resized.${ext}`;

            // Auto trigger download
            downloadLink.click();

            // Increment count and UI feedback
            if (!isPro) {
                count++;
                chrome.storage.sync.set({ resizeCount: count });
            }
            resizeCount = count; // update local var for current session too if needed

            // Clean up memory
            setTimeout(() => URL.revokeObjectURL(url), 1000);

            // Show post-resize options
            postResizeArea.classList.remove('hidden');

            trackAnalytics('feature_used', {
                feature: 'resize',
                format: ext,
                is_pro: isPro,
            });

            if (count === 3 && !isPro) {
                showSurveyToast();
                chrome.storage.local.set({ surveyCompleted: true }); // survey preference can stay local
            }
        });
    });
});

// Paywall Logic — each plan row uses data-plan matching a key in PAYMENT_LINK_BY_PLAN
if (paywallModal) {
    paywallModal.addEventListener('click', (e) => {
        const planBtn = e.target.closest('.paywall-plan-btn');
        if (!planBtn) return;
        const plan = planBtn.getAttribute('data-plan');
        if (plan) onPaywallPlanSelected(plan, planBtn);
    });
}

function closePaywall() {
    if (paywallModal) paywallModal.classList.add('hidden');
    resetCheckoutEmailCapture();
}

if (paywallModalClose) paywallModalClose.addEventListener('click', closePaywall);
if (paywallModal) paywallModal.addEventListener('click', (e) => { if (e.target === paywallModal) closePaywall(); });

function normalizeEmail(raw) {
    return (raw || '').trim().toLowerCase();
}

function setRestoreFormLoading(loading) {
    if (restoreSubmitBtn) restoreSubmitBtn.disabled = loading;
    if (restoreEmailInput) restoreEmailInput.disabled = loading;
}

function setRestoreFeedback(kind, message) {
    if (!restoreModalFeedback) return;
    restoreModalFeedback.classList.remove('hidden', 'is-loading', 'is-success', 'is-error');
    if (kind === 'loading') restoreModalFeedback.classList.add('is-loading');
    else if (kind === 'success') restoreModalFeedback.classList.add('is-success');
    else if (kind === 'error') restoreModalFeedback.classList.add('is-error');
    restoreModalFeedback.textContent = message;
}

function openRestoreModal() {
    if (!restoreModal) return;
    if (typeof trackMonetizationEvent === 'function') {
        trackMonetizationEvent('restore_attempted');
    }
    restoreModal.classList.remove('hidden');
    setRestoreFormLoading(false);
    if (restoreEmailInput) restoreEmailInput.value = '';
    if (restoreModalFeedback) {
        restoreModalFeedback.classList.add('hidden');
        restoreModalFeedback.classList.remove('is-loading', 'is-success', 'is-error');
        restoreModalFeedback.textContent = '';
    }
    setTimeout(() => restoreEmailInput && restoreEmailInput.focus(), 50);
}

function closeRestoreModal() {
    if (!restoreModal) return;
    restoreModal.classList.add('hidden');
    setRestoreFormLoading(false);
    if (restoreModalFeedback) {
        restoreModalFeedback.classList.add('hidden');
        restoreModalFeedback.classList.remove('is-loading', 'is-success', 'is-error');
        restoreModalFeedback.textContent = '';
    }
}

function openSettings() {
    if (!settingsOverlay) return;
    settingsOverlay.classList.remove('hidden');
}

function closeSettings() {
    if (!settingsOverlay) return;
    settingsOverlay.classList.add('hidden');
}

function setFeatureRequestFormLoading(loading) {
    if (featureRequestSubmitBtn) featureRequestSubmitBtn.disabled = loading;
    if (featureRequestInput) featureRequestInput.disabled = loading;
}

function setFeatureRequestFeedback(kind, message) {
    if (!featureRequestFeedback) return;
    featureRequestFeedback.classList.remove('hidden', 'is-loading', 'is-success', 'is-error');
    if (kind === 'loading') featureRequestFeedback.classList.add('is-loading');
    else if (kind === 'success') featureRequestFeedback.classList.add('is-success');
    else if (kind === 'error') featureRequestFeedback.classList.add('is-error');
    featureRequestFeedback.textContent = message;
}

function openFeatureRequestModal() {
    if (!featureRequestModal) return;
    featureRequestModal.classList.remove('hidden');
    featureRequestModal.setAttribute('aria-hidden', 'false');
    setFeatureRequestFormLoading(false);
    if (featureRequestInput) featureRequestInput.value = '';
    if (featureRequestFeedback) {
        featureRequestFeedback.classList.add('hidden');
        featureRequestFeedback.classList.remove('is-loading', 'is-success', 'is-error');
        featureRequestFeedback.textContent = '';
    }
    setTimeout(() => featureRequestInput && featureRequestInput.focus(), 50);
}

function closeFeatureRequestModal() {
    if (!featureRequestModal) return;
    featureRequestModal.classList.add('hidden');
    featureRequestModal.setAttribute('aria-hidden', 'true');
    setFeatureRequestFormLoading(false);
    if (featureRequestFeedback) {
        featureRequestFeedback.classList.add('hidden');
        featureRequestFeedback.classList.remove('is-loading', 'is-success', 'is-error');
        featureRequestFeedback.textContent = '';
    }
}

async function runFeatureRequestSubmit() {
    const request = (featureRequestInput && featureRequestInput.value || '').trim();
    if (!request) {
        setFeatureRequestFeedback('error', 'Please describe your feature idea.');
        return;
    }
    if (typeof submitFeatureRequest !== 'function') {
        setFeatureRequestFeedback('error', 'Could not submit. Please try again later.');
        return;
    }

    setFeatureRequestFormLoading(true);
    setFeatureRequestFeedback('loading', 'Submitting…');

    chrome.storage.sync.get(['proEmail', 'userEmail'], async (data) => {
        const proEmail =
            typeof data.proEmail === 'string' ? data.proEmail.trim().toLowerCase() : '';
        const userEmail =
            typeof data.userEmail === 'string' ? data.userEmail.trim().toLowerCase() : '';
        const email = proEmail || userEmail || null;

        try {
            await submitFeatureRequest(request, email);
            setFeatureRequestFormLoading(false);
            if (featureRequestInput) featureRequestInput.value = '';
            setFeatureRequestFeedback('success', 'Thanks! Your request was submitted.');
        } catch {
            setFeatureRequestFormLoading(false);
            setFeatureRequestFeedback('error', 'Could not submit. Please try again later.');
        }
    });
}

if (settingsVersion) {
    try {
        settingsVersion.textContent = 'Version ' + chrome.runtime.getManifest().version;
    } catch (_) {
        settingsVersion.hidden = true;
    }
}

async function runRestoreEntitlement() {
    const email = normalizeEmail(restoreEmailInput && restoreEmailInput.value);
    if (!email) {
        setRestoreFeedback('error', 'Please enter an email address.');
        return;
    }

    setRestoreFormLoading(true);
    setRestoreFeedback('loading', 'Checking purchase...');

    try {
        const res = await fetch(ENTITLEMENT_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, product_key: PRODUCT_KEY }),
        });

        let data = {};
        try {
            data = await res.json();
        } catch {
            data = {};
        }

        if (!res.ok) {
            setRestoreFormLoading(false);
            setRestoreFeedback('error', 'Could not verify purchase. Please try again later.');
            trackAnalytics('error_seen', { context: 'restore_entitlement', status: res.status });
            return;
        }

        if (data.active === true) {
            setRestoreFeedback('success', 'Pro unlocked 🎉');
            identifyAnalyticsUser(email);
            trackAnalytics('purchase_restored');
            chrome.storage.sync.set({ isPro: true, proEmail: email, userEmail: email }, () => {
                updateProStatusUI();
                if (paywallModal) paywallModal.classList.add('hidden');
            });
            setTimeout(() => closeRestoreModal(), 1600);
            return;
        }

        setRestoreFormLoading(false);
        setRestoreFeedback('error', 'No active purchase found for this email.');
        trackAnalytics('error_seen', { context: 'restore_entitlement', reason: 'inactive' });
    } catch {
        setRestoreFormLoading(false);
        setRestoreFeedback('error', 'Could not verify purchase. Check your connection and try again.');
        trackAnalytics('error_seen', { context: 'restore_entitlement', reason: 'network' });
    }
}

if (appRoot) {
    appRoot.addEventListener('click', (e) => {
        const el = e.target;
        if (el.closest && (el.closest('#headerRestoreBtn') || el.closest('#restorePurchasePaywall'))) {
            e.preventDefault();
            openRestoreModal();
        }
    });
}

if (restoreSubmitBtn) {
    restoreSubmitBtn.addEventListener('click', () => runRestoreEntitlement());
}

if (settingsBtn) {
    settingsBtn.addEventListener('click', openSettings);
}

if (settingsCloseBtn) {
    settingsCloseBtn.addEventListener('click', closeSettings);
}

if (settingsRestoreBtn) {
    settingsRestoreBtn.addEventListener('click', () => {
        closeSettings();
        openRestoreModal();
    });
}

if (settingsRequestFeatureBtn) {
    settingsRequestFeatureBtn.addEventListener('click', () => {
        closeSettings();
        openFeatureRequestModal();
    });
}

if (settingsOverlay) {
    settingsOverlay.addEventListener('click', (e) => {
        if (e.target === settingsOverlay) closeSettings();
    });
}

if (manageSubscriptionBtn) {
    manageSubscriptionBtn.addEventListener('click', () => {
        resolveBillingEmail(({ email }) => {
            void openBillingPortal(email, PRODUCT_KEY);
        });
    });
}

if (restoreEmailInput) {
    restoreEmailInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            runRestoreEntitlement();
        }
    });
}

if (restoreModalClose) {
    restoreModalClose.addEventListener('click', () => closeRestoreModal());
}

if (restoreModal) {
    restoreModal.addEventListener('click', (e) => {
        if (e.target === restoreModal && restoreSubmitBtn && !restoreSubmitBtn.disabled) {
            closeRestoreModal();
        }
    });
}

document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (restoreModal && !restoreModal.classList.contains('hidden')) closeRestoreModal();
    else if (paywallModal && !paywallModal.classList.contains('hidden')) closePaywall();
});

if (featureRequestSubmitBtn) {
    featureRequestSubmitBtn.addEventListener('click', () => runFeatureRequestSubmit());
}
if (featureRequestModalClose) {
    featureRequestModalClose.addEventListener('click', () => closeFeatureRequestModal());
}
if (featureRequestModal) {
    featureRequestModal.addEventListener('click', (e) => {
        if (
            e.target === featureRequestModal &&
            featureRequestSubmitBtn &&
            !featureRequestSubmitBtn.disabled
        ) {
            closeFeatureRequestModal();
        }
    });
}

// ----- Functions ----- //

function handleFileSelect(file) {
    if (!file.type.startsWith('image/')) {
        alert('Please drop an image file.');
        return;
    }

    originalFile = file;
    fileNameDisplay.textContent = file.name;

    const reader = new FileReader();
    reader.onload = function (e) {
        const img = new Image();
        img.onload = function () {
            originalImage = img;

            // Set default values
            widthInput.value = img.width;
            heightInput.value = img.height;

            // Update Preview (Side Panel specific)
            const previewImg = document.getElementById('previewImg');
            const previewMeta = document.getElementById('previewMeta');
            if (previewImg) {
                previewImg.src = e.target.result;
            }
            if (previewMeta) {
                previewMeta.textContent = `Original: ${img.width} x ${img.height}`;
            }

            // Switch current view
            dropZone.classList.add('hidden');
            controlsArea.classList.remove('hidden');
            postResizeArea.classList.add('hidden'); // hidden until resize is done
        };
        img.src = e.target.result;
    };
    reader.readAsDataURL(file);
}

function resetUI() {
    originalImage = null;
    originalFile = null;
    dropZone.classList.remove('hidden');
    controlsArea.classList.add('hidden');
    postResizeArea.classList.add('hidden');
    fileInput.value = ''; // clear input
}

function showSurveyToast() {
    const toast = document.createElement('div');
    toast.className = 'toast-survey'; // Use class from CSS
    toast.textContent = "We'd love your feedback! Click here to take a quick survey.";

    toast.addEventListener('click', () => {
        window.open('https://docs.google.com/forms/d/16wFXhKvtveoL4a1xuAWw135BwXNc1yKmU-5En3BKCA8/edit', '_blank');
        document.body.removeChild(toast);
    });
    document.body.appendChild(toast);
}

function resizeImage(file, targetWidth, targetHeight, callback) {
    const img = new Image();
    img.onload = function () {
        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext('2d');

        // Draw directly to dimensions (stretching if ratio not locked, which is expected behavior for resize tools if user overrides)
        // If they locked ratio, the targetWidth/Height input will already be correct.
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

        // Get selected format
        const format = document.getElementById('formatSelect').value;

        canvas.toBlob((blob) => {
            callback(blob);
        }, format, 0.9); // 0.9 quality default
    };
    img.src = URL.createObjectURL(file);
}

// ----- Tab Logic ----- //
const tabs = document.querySelectorAll('.tab-btn');
tabs.forEach(tab => {
    tab.addEventListener('click', () => {
        // Toggle Active Class
        tabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');

        // Toggle View Panes
        const mode = tab.getAttribute('data-tab');
        document.getElementById('originalView').classList.add('hidden');
        document.getElementById('outputView').classList.add('hidden');

        if (mode === 'original') {
            document.getElementById('originalView').classList.remove('hidden');
        } else {
            document.getElementById('outputView').classList.remove('hidden');
            triggerOutputPreview();
        }
    });
});

// ----- Real-time Output Preview Logic ----- //
let debounceTimer;
function triggerOutputPreview() {
    const outputView = document.getElementById('outputView');
    if (!outputView || !originalFile || outputView.classList.contains('hidden')) return;

    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
        const w = parseInt(widthInput.value);
        const h = parseInt(heightInput.value);
        if (w > 0 && h > 0) {
            updateOutputPreview(w, h);
        }
    }, 500); // 500ms debounce
}

// Attach to inputs
widthInput.addEventListener('input', triggerOutputPreview);
heightInput.addEventListener('input', triggerOutputPreview);
document.getElementById('formatSelect').addEventListener('change', triggerOutputPreview);

function updateOutputPreview(width, height) {
    const loading = document.getElementById('loadingIndicator');
    const outputImg = document.getElementById('outputImg');
    const outputMeta = document.getElementById('outputMeta');

    if (!outputImg || !outputMeta) return;

    if (loading) loading.classList.remove('hidden');
    outputImg.style.opacity = '0.5';

    resizeImage(originalFile, width, height, (blob) => {
        const url = URL.createObjectURL(blob);
        outputImg.src = url;
        outputMeta.textContent = `Output: ${width} x ${height} • ${(blob.size / 1024).toFixed(1)} KB`;

        if (loading) loading.classList.add('hidden');
        outputImg.style.opacity = '1';

        // Cleanup old blob if needed (simple implementation just creates new ones, browser cleans up on reload, but good practice to revoke if high freq)
        // For preview, we might leak objects if user resizes 1000 times. 
        // Ideally store the last objectURL and revoke it.
        if (outputImg.dataset.lastUrl) {
            URL.revokeObjectURL(outputImg.dataset.lastUrl);
        }
        outputImg.dataset.lastUrl = url;
    });
}

// Initial Setup
document.addEventListener('DOMContentLoaded', function () {
    trackAnalytics('extension_opened');
    // Check Status on Load
    updateProStatusUI();

    // Listen for storage changes in case it updates elsewhere (e.g. sync from another device)
    chrome.storage.onChanged.addListener((changes, area) => {
        if (area === 'sync' && changes.isPro) {
            updateProStatusUI();
            if (changes.isPro.newValue === true && paywallModal) {
                paywallModal.classList.add('hidden');
            }
        } else if (area === 'sync' && (changes.proEmail || changes.userEmail)) {
            updateProStatusUI();
        }
    });
});

function updateProStatusUI() {
    chrome.storage.sync.get(['isPro', 'proEmail', 'userEmail'], (result) => {
        const isPro = !!result.isPro;
        const btn = document.getElementById('subscribeButton');
        const hr = document.getElementById('headerRestoreBtn');
        const manageBtn = document.getElementById('manageSubscriptionBtn');
        const proEmail =
            typeof result.proEmail === 'string' ? result.proEmail.trim().toLowerCase() : '';
        const userEmail =
            typeof result.userEmail === 'string' ? result.userEmail.trim().toLowerCase() : '';
        const billingEmail = proEmail || userEmail || '';

        if (hr) {
            hr.classList.toggle('hidden', isPro);
        }

        if (manageBtn) {
            manageBtn.hidden = !(isPro || billingEmail);
        }

        if (isPro && btn) {
            btn.className = 'badge-pro';
            btn.innerHTML = '<span class="badge-pro-icon">⭐</span> PRO Member';

            const newBtn = btn.cloneNode(true);
            btn.parentNode.replaceChild(newBtn, btn);
        }
    });
}

function resolveBillingEmail(callback) {
    chrome.storage.sync.get(['isPro', 'proEmail', 'userEmail'], (data) => {
        const proEmail =
            typeof data.proEmail === 'string' ? data.proEmail.trim().toLowerCase() : '';
        const userEmail =
            typeof data.userEmail === 'string' ? data.userEmail.trim().toLowerCase() : '';
        callback({
            isPro: data.isPro === true,
            email: proEmail || userEmail || '',
        });
    });
}

async function openBillingPortal(email, productKey) {
    if (!email) {
        alert(BILLING_PORTAL_MISSING_EMAIL);
        return;
    }
    try {
        const res = await fetch(BILLING_PORTAL_URL, {
            method: 'POST',
            headers: getSupabaseAuthHeaders(),
            body: JSON.stringify({ email, product_key: productKey }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.url) {
            chrome.tabs.create({ url: data.url });
            return;
        }
    } catch (_) {
        /* fall through */
    }
    alert(BILLING_PORTAL_ERROR);
}
