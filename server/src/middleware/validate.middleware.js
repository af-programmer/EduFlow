const AppError = require('../utils/AppError');
const t = require('../locales/he');

function translate({ type, path, context }) {
  const text = t.validation[type] ?? t.validation.default;
  const field = t.fields[path[0]] ?? path[0];
  return `${field}: ${typeof text === 'function' ? text(context) : text}`;
}

function validate(schema, property = 'body') {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[property], { abortEarly: false, stripUnknown: true });

    if (error) {
      const messages = error.details.map(translate).join(', ');
      return next(new AppError(messages, 422));
    }

    req[property] = value;
    next();
  };
}

module.exports = { validate };
