import { AxiosError } from "axios";
import { Notify } from "quasar";
import type { Router } from "vue-router";

export function handleGenericAxiosError(error: unknown) {
  if (!(error instanceof AxiosError)) {
    return;
  }

  if (error.status === 403) {
    console.error(error.response?.data);
    Notify.create({
      message: error.response?.data?.message || "Access denied.",
      type: "negative",
      position: "top",
    });

    return;
  }

  if (error.status === 500) {
    Notify.create({
      message: "Server Error",
      type: "negative",
      position: "top",
    });

    return;
  }

  console.error(error.response?.data);
  Notify.create({
    message: "Unexpected Error",
    type: "negative",
    position: "top",
  });

  return;
}

export function handleResourceNotfoundError(error: unknown, router: Router) {
  if (!(error instanceof AxiosError)) {
    return;
  }

  if (error.status === 404) {
    void router.push("/404");
    return;
  }

  handleGenericAxiosError(error);
}
