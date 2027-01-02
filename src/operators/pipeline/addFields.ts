import { evalExpr } from "../../core/_internal";
import { Iterator } from "../../lazy";
import { Any, AnyObject, Options } from "../../types";
import {
  cloneDeep,
  isArray,
  isObject,
  isOperator,
  removeValue,
  resolve,
  setValue
} from "../../util";

/** Checks for a nested document of fields, as opposed to an operator expression or a value. */
function isNestedFields(expr: Any): expr is AnyObject {
  if (!isObject(expr)) return false;
  const keys = Object.keys(expr);
  return keys.length > 0 && !isOperator(keys[0]);
}

/**
 * Returns a copy of the value with the nested fields added. Fields that are not in the expression are kept.
 * An array has the fields added to each item, and any other value is replaced with a new object.
 */
function addNestedFields(
  value: Any,
  expr: AnyObject,
  evaluate: (expr: Any) => Any
): Any {
  if (isArray(value)) {
    return value.map(v => addNestedFields(v, expr, evaluate));
  }

  const result: AnyObject = isObject(value) ? { ...value } : {};
  for (const key of Object.keys(expr)) {
    const newValue = isNestedFields(expr[key])
      ? addNestedFields(result[key], expr[key], evaluate)
      : evaluate(expr[key]);
    if (newValue !== undefined) {
      result[key] = newValue;
    } else {
      delete result[key];
    }
  }
  return result;
}

/**
 * Adds new fields to documents. $addFields outputs documents that contain
 * all existing fields from the input documents and newly added fields.
 *
 * See {@link https://www.mongodb.com/docs/manual/reference/operator/aggregation/addFields/ usage}.
 */
export function $addFields(
  coll: Iterator,
  expr: AnyObject,
  options: Options
): Iterator {
  const newFields = Object.keys(expr);

  if (newFields.length === 0) return coll;

  return coll.map((obj: AnyObject) => {
    const newObj = { ...obj };
    const evaluate = (e: Any) => evalExpr(obj, e, options);
    for (const field of newFields) {
      const fieldExpr = expr[field];
      // clone the existing value because later stages may modify the fields that are kept.
      const newValue = isNestedFields(fieldExpr)
        ? addNestedFields(
            cloneDeep(resolve(newObj, field)),
            fieldExpr,
            evaluate
          )
        : evaluate(fieldExpr);
      if (newValue !== undefined) {
        setValue(newObj, field, newValue);
      } else {
        removeValue(newObj, field);
      }
    }
    return newObj;
  });
}
