// These two settings are public. Never put GitHub tokens or the Turnstile secret here.
// Leave BOTH empty to use the existing AIO Formspree inbox during setup.
// Set BOTH to enable direct delivery to the private GitHub CSV via the Worker.
window.AIO_INQUIRIES = Object.freeze({
  workerURL: "",
  turnstileSiteKey: ""
});
