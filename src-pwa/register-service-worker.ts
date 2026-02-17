import { Notify } from "quasar";
import { register } from "register-service-worker";
import { NOTIFICATION_POSITION } from "src/utils/notification-defaults";

// The ready(), registered(), cached(), updatefound() and updated()
// events passes a ServiceWorkerRegistration instance in their arguments.
// ServiceWorkerRegistration: https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerRegistration
const workerFile = process.env.SERVICE_WORKER_FILE;
if (workerFile !== undefined) {
  register(workerFile, {
    // The registrationOptions object will be passed as the second argument
    // to ServiceWorkerContainer.register()
    // https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerContainer/register#Parameter

    // registrationOptions: { scope: './' },

    ready(/* registration */) {
      // console.log('Service worker is active.')
    },

    registered(/* registration */) {
      // console.log('Service worker has been registered.')
    },

    cached(/* registration */) {
      // console.log('Content has been cached for offline use.')
    },

    updatefound(/* registration */) {
      // console.log('New content is downloading.')
    },

    updated(registration) {
      // Show a notification with the option to update
      Notify.create({
        position: NOTIFICATION_POSITION,
        message: "App update available!",
        color: "info",
        icon: "browser_updated",
        actions: [
          {
            label: "Refresh now",
            noCaps: true,
            color: "white",
            handler: () => {
              // Tell the waiting service worker to skip waiting and become active
              if (registration && registration.waiting) {
                registration.waiting.postMessage({ type: "SKIP_WAITING" });
              }
            },
          },
          {
            label: "Later",
            noCaps: true,
            color: "white",
            handler: () => {},
          },
        ],
        timeout: 0,
      });
    },

    offline() {
      // console.log('No internet connection found. App is running in offline mode.')
    },

    error(err) {
      console.error("Error during service worker registration:", err);
    },
  });

  // Listen for controlling service worker changes
  let refreshing = false;
  navigator.serviceWorker?.addEventListener("controllerchange", () => {
    if (refreshing) {
      return;
    }

    refreshing = true;
    window.location.reload();
  });
}
