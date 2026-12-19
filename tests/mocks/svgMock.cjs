const React = require("react");

const SvgMock = React.forwardRef(function SvgMock(props, ref) {
  return React.createElement("svg", {
    ...props,
    ref,
    "data-testid": props["data-testid"] || "svg-mock",
  });
});

SvgMock.ReactComponent = SvgMock;
SvgMock.default = SvgMock;
module.exports = SvgMock;
