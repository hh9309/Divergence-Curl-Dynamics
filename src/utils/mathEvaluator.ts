/**
 * Safe compilation and numerical differentiation of vector fields
 */

export function compileFormula(expr: string): (x: number, y: number) => number {
  // Sanitize and normalize input
  let sanitized = expr.toLowerCase().trim();

  // If empty, return 0
  if (!sanitized) return () => 0;

  // Replace common syntax
  sanitized = sanitized.replace(/\bpi\b/g, "Math.PI");
  sanitized = sanitized.replace(/\be\b/g, "Math.E");

  // Support standard mathematical functions
  const allowedFunctions = [
    "sin", "cos", "tan", "asin", "acos", "atan", "atan2",
    "sinh", "cosh", "tanh", "exp", "log", "sqrt", "abs", "pow", "sign"
  ];

  allowedFunctions.forEach((fn) => {
    const regex = new RegExp(`\\b${fn}\\b`, "g");
    sanitized = sanitized.replace(regex, `Math.${fn}`);
  });

  // Handle exponents safely
  sanitized = sanitized.replace(/\^/g, "**");

  // Basic sanity check to prevent arbitrary execution code
  // Allow only standard mathematical symbols, variables, numbers, and Math properties
  const safeCharRegex = /^[a-z0-9\s+\-*/%().,**]+$/;
  const isMatch = safeCharRegex.test(sanitized);

  // Strip anything that looks like function calls other than Math.xxx
  const blockList = ["window", "document", "eval", "process", "require", "fetch", "xmlhttprequest", "cookie", "storage"];
  const containsBlock = blockList.some((item) => sanitized.includes(item));

  if (!isMatch || containsBlock) {
    console.warn("Rejected formula for safety reasons:", expr);
    return () => 0;
  }

  try {
    // Construct function in a sandboxed-like way
    const compiled = new Function("x", "y", `
      try {
        const result = (${sanitized});
        return isNaN(result) || !isFinite(result) ? 0 : result;
      } catch (e) {
        return 0;
      }
    `);

    // Warm-up test
    compiled(0.5, 0.5);
    return compiled as (x: number, y: number) => number;
  } catch (err) {
    console.error("Failed to compile math expression:", expr, err);
    return () => 0;
  }
}

/**
 * Calculates numerical divergence and curl at any point (x, y)
 * using high-precision central differences.
 * 
 * div F = dFx/dx + dFy/dy
 * curl F = dFy/dx - dFx/dy
 */
export function evaluateFieldDynamics(
  x: number,
  y: number,
  evalFx: (x: number, y: number) => number,
  evalFy: (x: number, y: number) => number,
  h = 0.001
): {
  fxVal: number;
  fyVal: number;
  divVal: number;
  curlVal: number;
  magnitude: number;
} {
  const fxVal = evalFx(x, y);
  const fyVal = evalFy(x, y);
  const magnitude = Math.sqrt(fxVal * fxVal + fyVal * fyVal);

  // Central differences for Fx partials
  const dfx_dx = (evalFx(x + h, y) - evalFx(x - h, y)) / (2 * h);
  const dfx_dy = (evalFx(x, y + h) - evalFx(x, y - h)) / (2 * h);

  // Central differences for Fy partials
  const dfy_dx = (evalFy(x + h, y) - evalFy(x - h, y)) / (2 * h);
  const dfy_dy = (evalFy(x, y + h) - evalFy(x, y - h)) / (2 * h);

  const divVal = dfx_dx + dfy_dy;
  const curlVal = dfy_dx - dfx_dy;

  return {
    fxVal,
    fyVal,
    divVal: Math.abs(divVal) < 1e-9 ? 0 : divVal,
    curlVal: Math.abs(curlVal) < 1e-9 ? 0 : curlVal,
    magnitude,
  };
}
