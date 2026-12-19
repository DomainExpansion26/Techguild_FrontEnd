/**
 * Minimal Babel plugin to rewrite Vite's `import.meta` / `import.meta.env`
 * into a Jest-friendly object backed by `globalThis.__VITE_ENV__`.
 */
module.exports = function transformImportMetaEnv({ types: t }) {
  return {
    name: "transform-import-meta-env",
    visitor: {
      MetaProperty(path) {
        if (
          path.node.meta &&
          path.node.meta.name === "import" &&
          path.node.property &&
          path.node.property.name === "meta"
        ) {
          path.replaceWith(
            t.objectExpression([
              t.objectProperty(
                t.identifier("env"),
                t.logicalExpression(
                  "||",
                  t.memberExpression(
                    t.identifier("globalThis"),
                    t.identifier("__VITE_ENV__")
                  ),
                  t.objectExpression([])
                )
              ),
            ])
          );
        }
      },
    },
  };
};
