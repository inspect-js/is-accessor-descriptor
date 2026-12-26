'use strict';

var hasOwn = require('hasown');
var getProto = require('get-proto');
var gOPD = require('gopd');

var isObject = function (val) {
	return val !== null && typeof val === 'object' && !Array.isArray(val);
};

/*
 * Ordinary prototype chains are finite, but a Proxy's `getPrototypeOf` trap
 * can produce an endless one, so the walk has to stop somewhere.
 */
var MAX_DEPTH = 1e4;

/*
 * Returns null if the prototype can not be determined (a `getPrototypeOf` trap
 * or a `constructor` getter that throws, a missing constructor, etc.).
 * `constructor.prototype` is only a guess at the real prototype, so it is only
 * used in engines that provide no way to get the real one.
 */
var getPrototype = function (obj) {
	try {
		return getProto ? getProto(obj) : obj.constructor.prototype;
	} catch (e) {
		return null;
	}
};

module.exports = function isAccessorDescriptor(obj, key, checkProto) {
	if (!isObject(obj)) {
		return false;
	}

	if (arguments.length > 1) {
		var current = obj;
		for (var depth = 0; current && depth < MAX_DEPTH; depth += 1) {
			if (hasOwn(current, key)) {
				return gOPD ? isAccessorDescriptor(gOPD(current, key)) : true;
			}

			if (checkProto === false) {
				return false;
			}

			var proto = getPrototype(current);
			current = proto === current ? null : proto;
		}

		return false;
	}

	var desc = obj;
	if (
		(!hasOwn(desc, 'get') && !hasOwn(desc, 'set'))
		|| (!hasOwn(desc, 'enumerable') && !hasOwn(desc, 'configurable'))
	) {
		return false;
	}

	for (var descKey in desc) { // eslint-disable-line no-restricted-syntax
		if (hasOwn(desc, descKey)) {
			if (
				descKey !== 'get'
				&& descKey !== 'set'
				&& descKey !== 'enumerable'
				&& descKey !== 'configurable'
			) {
				return false;
			}

			var val = desc[descKey];
			if (descKey === 'get' || descKey === 'set') {
				if (typeof val !== 'undefined' && typeof val !== 'function') {
					return false;
				}
			} else if (typeof val !== 'boolean') {
				return false;
			}
		}
	}
	return true;
};
