import { renderWidget, usePlugin } from "@remnote/plugin-sdk";
import { Study } from "../StudyPane";

function Anatomy() {
  const plugin = usePlugin();
  return <Study plugin={plugin} />;
}

renderWidget(Anatomy);
