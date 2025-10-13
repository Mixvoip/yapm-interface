<script setup lang="ts">
/* ============ PROPS ============ */

/* ============ EMITS ============ */

/* ========= LOCAL SCOPE ========= */

/* ============= REFS ============ */

/* ============ HOOKS ============ */

/* =========== METHODS =========== */
</script>

<template>
  <div class="fullscreen text-center q-pa-md flex flex-center">
    <div class="row items-center q-gutter-xl">
      <!-- Logo Section -->
      <div class="col-auto flex flex-center">
        <q-img src="/yapm.png" alt="yapm logo" width="200px" height="200px" />
      </div>

      <!-- Divider -->
      <div class="col-auto bg-primary">
        <div class="vertical-divider"></div>
      </div>

      <!-- 404 Content -->
      <div class="col column items-center">
        <div class="text-h1 q-mb-sm text-primary">404</div>

        <div class="text-subtitle1 q-mb-md" style="opacity: 0.7">Oops. The page you're looking for doesn't exist.</div>

        <q-btn label="Home" to="/" color="primary" unelevated no-caps icon="home" class="q-mt-md" />
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.text-h1 {
  font-size: 15vh;
  font-weight: 700;
}

.vertical-divider {
  width: 2px;
  height: 200px;
}
</style>
