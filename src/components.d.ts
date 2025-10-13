import type MyQBtn from "components/ui/MyQBtn.vue";
import type MyQCard from "components/ui/MyQCard.vue";
import type MyQForm from "components/ui/MyQForm.vue";

declare module "vue" {
  export interface GlobalComponents {
    MyQBtn: typeof MyQBtn;
    MyQForm: typeof MyQForm;
    MyQCard: typeof MyQCard;
  }
}
