import { ReactElement, ReactNode, useState } from "react";
import { routerHook } from "@decky/api";
import { useSettings } from "../hooks/useSettings";
import { IisuErrorBoundary } from "../components/IisuErrorBoundary";
import { IisuLauncher, IisuViewMode } from "../components/IisuLauncher";
import { IisuLibraryView } from "../components/IisuLibraryView";

interface RouteGuardProps {
  mode: IisuViewMode;
  original: ReactNode;
}

function RouteGuard({ mode, original }: RouteGuardProps) {
  const settings = useSettings();
  const [temporaryNative, setTemporaryNative] = useState(false);

  const isEnabled =
    mode === "home" ? settings.replaceHome : settings.replaceLibrary;

  if (!isEnabled || temporaryNative) {
    return <>{original}</>;
  }

  return (
    <IisuErrorBoundary fallback={original}>
      {mode === "library" ? (
        <IisuLibraryView
          onTemporaryNative={() => setTemporaryNative(true)}
        />
      ) : (
        <IisuLauncher
          mode={mode}
          onTemporaryNative={() => setTemporaryNative(true)}
        />
      )}
    </IisuErrorBoundary>
  );
}

type RoutePatchHandle = {
  path: string;
  patch: ReturnType<typeof routerHook.addPatch>;
};

function createRoutePatch(mode: IisuViewMode) {
  return (props: {
    path?: string;
    children?: ReactElement | ((...args: any[]) => ReactNode);
    renderFunc?: (...args: any[]) => ReactNode;
    render?: (...args: any[]) => ReactNode;
  }) => {
    if (!props) return props;

    if (typeof props.children === "function") {
      const origChildrenFn = props.children;
      props.children = (...args: any[]) => (
        <RouteGuard mode={mode} original={origChildrenFn(...args)} />
      );
      return props;
    }

    if (props.children !== undefined && props.children !== null) {
      const origElement = props.children;
      props.children = <RouteGuard mode={mode} original={origElement} />;
      return props;
    }

    if (typeof props.renderFunc === "function") {
      const origRenderFunc = props.renderFunc;
      props.renderFunc = (...args: any[]) => (
        <RouteGuard mode={mode} original={origRenderFunc(...args)} />
      );
      return props;
    }

    if (typeof props.render === "function") {
      const origRender = props.render;
      props.render = (...args: any[]) => (
        <RouteGuard mode={mode} original={origRender(...args)} />
      );
      return props;
    }

    return props;
  };
}

export function registerIisuRoutePatches(): () => void {
  const handles: RoutePatchHandle[] = [];

  const targets: Array<{ path: string; mode: IisuViewMode }> = [
    { path: "/library/home", mode: "home" },
    { path: "/library", mode: "library" },
  ];

  for (const target of targets) {
    try {
      const patch = routerHook.addPatch(
        target.path,
        createRoutePatch(target.mode)
      );
      handles.push({ path: target.path, patch });
    } catch (err) {
      console.error(
        `[decky-iisu] Failed to patch route ${target.path}:`,
        err
      );
    }
  }

  return () => {
    for (const handle of handles) {
      try {
        routerHook.removePatch(handle.path, handle.patch);
      } catch (err) {
        console.warn(
          `[decky-iisu] Failed to remove patch for ${handle.path}:`,
          err
        );
      }
    }
  };
}
