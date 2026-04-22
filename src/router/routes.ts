import type { RouteRecordRaw } from "vue-router";

const routes: RouteRecordRaw[] = [
  {
    path: "/",
    component: () => import("layouts/EmptyLayout.vue"),
    children: [
      {
        path: "",
        component: () => import("pages/HomePage.vue"),
        meta: { requiresAuth: true },
      },
      {
        path: "login",
        component: () => import("pages/LoginPage.vue"),
      },
      {
        path: "register/:token",
        props: true,
        component: () => import("pages/RegisterPage.vue"),
      },
      {
        path: "time-based-share/:shareId",
        component: () => import("pages/TimeBasedSharePage.vue"),
        props: true,
        meta: { requiresAuth: true },
      },
    ],
    meta: { requiresAuth: false },
  },

  {
    path: "/",
    component: () => import("layouts/MainLayout.vue"),
    props: (route) => ({ search: route.query.externalSearch }),
    children: [
      {
        path: "admin",
        component: () => import("pages/AdminPage.vue"),
        children: [
          {
            path: "",
            redirect: "admin/users",
          },
          {
            path: "users",
            component: () => import("components/User/UsersTable.vue"),
          },
          {
            path: "groups",
            component: () => import("components/Group/GroupsTable.vue"),
          },
          {
            path: "audit-logs",
            component: () => import("components/AuditLog/AuditLogsTable.vue"),
            props: (route) => ({ search: route.query.search }),
          },
          {
            path: "shares",
            component: () => import("components/ShareProcess/ShareProcessesTable.vue"),
            props: (route) => ({ search: route.query.search }),
          },
        ],
        meta: { requiresAdmin: true },
      },
      {
        path: "group-management",
        component: () => import("pages/GroupManagementPage.vue"),
        meta: { requiresGroupManager: true },
      },
      {
        path: "my-shares",
        component: () => import("pages/MyShareProcessesPage.vue"),
        props: (route) => ({ search: route.query.search }),
      },
      {
        path: "settings",
        component: () => import("pages/SettingsPage.vue"),
      },
      {
        path: "vault/:vaultId",
        props: true,
        component: () => import("pages/VaultPage.vue"),
        children: [
          {
            path: "",
            component: () => import("pages/VaultDetailPage.vue"),
            props: true,
          },
          {
            path: "folder/:folderId",
            component: () => import("pages/FolderDetailPage.vue"),
            props: true,
          },
          {
            path: "password/:passwordId",
            component: () => import("pages/PasswordDetailPage.vue"),
            props: true,
          },
        ],
      },
    ],
    meta: { requiresAuth: true },
  },

  // Always leave this as last one,
  // but you can also remove it
  {
    path: "/:catchAll(.*)*",
    component: () => import("pages/ErrorNotFound.vue"),
  },
];

export default routes;
