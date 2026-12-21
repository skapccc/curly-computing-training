/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
define([], () => {
  const beforeSubmit = (context) => {
    log.debug('Hello from my first commit', context.type);
  };
  return { beforeSubmit };
});
