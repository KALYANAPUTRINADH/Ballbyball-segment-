let razorpayLoaderPromise: Promise<boolean> | null = null;

export function loadRazorpaySdk(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if ((window as any).Razorpay) return Promise.resolve(true);
  if (razorpayLoaderPromise) return razorpayLoaderPromise;

  razorpayLoaderPromise = new Promise<boolean>((resolve) => {
    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existingScript) {
      const checkReady = () => {
        if ((window as any).Razorpay) {
          resolve(true);
          return true;
        }
        return false;
      };
      if (checkReady()) return;
      existingScript.addEventListener('load', () => resolve(Boolean((window as any).Razorpay)), { once: true });
      existingScript.addEventListener('error', () => {
        razorpayLoaderPromise = null;
        resolve(false);
      }, { once: true });
      setTimeout(() => {
        if (!checkReady()) {
          // Script may have already failed silently before listener attached; inject fresh copy once
          const retryScript = document.createElement('script');
          retryScript.src = 'https://checkout.razorpay.com/v1/checkout.js';
          retryScript.async = true;
          retryScript.onload = () => resolve(Boolean((window as any).Razorpay));
          retryScript.onerror = () => {
            razorpayLoaderPromise = null;
            resolve(false);
          };
          document.body.appendChild(retryScript);
        }
      }, 1500);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(Boolean((window as any).Razorpay));
    script.onerror = () => {
      razorpayLoaderPromise = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });

  return razorpayLoaderPromise;
}
