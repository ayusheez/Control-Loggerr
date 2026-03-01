const Logger = require("./src/logger");
const RemoteTransport  = require("./src/transports/remote");
const StorageTransport = require("./src/transports/storage");

const defaultLogger = new Logger({
  level:         "debug",
  enabled:       true,
  showTimestamp: true,
  showLevel:     true,
  prefix:        "",
  historyLimit:  100,
});

module.exports = defaultLogger;
module.exports.Logger           = Logger;
module.exports.RemoteTransport  = RemoteTransport;
module.exports.StorageTransport = StorageTransport;