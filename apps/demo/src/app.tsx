/** @jsxImportSource @solidjs/web */
import { render } from "@solidjs/web";
import { App } from "@nox/app";
import { warmLastEditor } from "@nox/app/warmEditor";
import { evaluateWhen } from "@nox/query/when";
import { createAppServices } from "@nox/store/store";
import { extensions } from "./extensions";

warmLastEditor();
render(() => <App services={createAppServices({ extensions, evaluateWhen })} />, document.getElementById("root")!);
