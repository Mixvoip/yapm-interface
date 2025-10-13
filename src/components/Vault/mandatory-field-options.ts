import { FolderField } from "src/enums/FolderField";
import { PasswordField } from "src/enums/PasswordField";

export const passwordFieldOptions = [
  {
    label: "External id",
    value: PasswordField.ExternalId,
  },
  {
    label: "Target",
    value: PasswordField.Target,
  },
  {
    label: "Location",
    value: PasswordField.Location,
  },
];

export const folderFieldOptions = [
  {
    label: "External id",
    value: FolderField.ExternalId,
  },
];
