/**
 * CopilotKit runtime endpoint path suffix (relative to the controller prefix).
 *
 * Full URL served by the NestJS app is: `/copilot${COPILOT_RUNTIME_ENDPOINT_PATH}`
 * e.g. `/copilot/copilotkit`
 *
 * The frontend `runtimeUrl` must match this full URL (host + port + path).
 */
export const COPILOT_RUNTIME_ENDPOINT_PATH = '/copilotkit';

/**
 * Fully qualified route (controller prefix + handler path).
 * Keep in sync with the @Controller('copilot') decorator + the handler path.
 */
export const COPILOT_RUNTIME_FULL_PATH = `/copilot${COPILOT_RUNTIME_ENDPOINT_PATH}`;
