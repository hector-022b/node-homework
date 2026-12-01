const waitForRouteHandlerCompletion = async (func, req, res) => {
  let capturedError;

  const next = jest.fn((error) => {
    if (error) {
      capturedError = error;
    }
  });

  await func(req, res, next);

  if (capturedError) {
    throw capturedError;
  }

  return next;
};

module.exports = waitForRouteHandlerCompletion;