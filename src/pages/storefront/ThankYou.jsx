export function ThankYou() {
  return (
    <main className="storefront-theme section-spacing min-h-screen">
      <div className="container-custom text-center">
        <h1 className="text-4xl font-bold mb-6">Thank You!</h1>
        <p className="text-lg text-[var(--site-text)] mb-4">
          Your payment was successful. Check your email for confirmation.
        </p>
        <a href="/" className="text-[var(--site-brand-secondary-text)] hover:underline">
          Return to home
        </a>
      </div>
    </main>
  );
}
