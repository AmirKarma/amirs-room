export const loadRoom3DStage = () => import('../components/Room3DStage');

export function preloadRoom3DStage() {
  void loadRoom3DStage().catch(() => {
    // React reports a failed module request if the visitor opens the stage.
  });
}
