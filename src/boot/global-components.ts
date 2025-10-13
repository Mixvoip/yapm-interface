import MyQBtn from "components/ui/MyQBtn.vue";
import MyQCard from "components/ui/MyQCard.vue";
import MyQForm from "components/ui/MyQForm.vue";
import { boot } from "quasar/wrappers";

export default boot(({ app }) => {
  app.component("MyQBtn", MyQBtn);
  app.component("MyQForm", MyQForm);
  app.component("MyQCard", MyQCard);
});
