# ANGER Universal Controller Support

## Architecture

Keyboard, touch, and gamepad inputs are merged by `InputManager`. Gameplay scenes consume standardized state such as `moveX`, `lightAttack`, `dodge`, `guard`, and `pause`; combat code does not read physical controller buttons directly.

The browser Gamepad API is handled by `GamepadInput`. It detects connected/disconnected devices, identifies PlayStation, Xbox, and generic controllers, applies radial deadzone and sensitivity, exposes menu navigation, and optionally invokes the vibration actuator.

## Compatibility

- PlayStation controllers use standard mapping indices: Square 2, Triangle 3, Circle 1, Cross 0, L1 4, L2 6, R1 5, R2 7, Options 9.
- Xbox controllers use standard mapping indices: X 2, Y 3, B 1, A 0, LB 4, LT 6, RB 5, RT 7, Menu 9.
- Generic and nonstandard controllers fall back to the standard layout when available. Other layouts can be assigned in Controller settings.

## Mapping

The default story mappings are:

| Action | PlayStation | Xbox |
| --- | --- | --- |
| Move | Left stick / D-pad | Left stick / D-pad |
| Light attack | Square | X |
| Heavy attack | Triangle | Y |
| Dodge | Circle | B |
| Upper guard | L1 | LB |
| Middle guard | L2 | LT |
| Pause | Options | Menu |

The controller settings page allows every story combat action to be remapped. Conflicting assignments are rejected. Keyboard and touch controls remain available and can be used simultaneously.

The 1v1 settings have a separate **1V1 PAD** tab. Player 1 uses gamepad index 0 and Player 2 uses gamepad index 1. Left/right movement, jump, hit, skill, and ultimate can be remapped independently for each player.

## Settings

Controller settings are versionless JSON stored in local storage under `anger-controller-settings`. Values are sanitized on load. Supported settings are enable/disable, radial deadzone, sensitivity, vibration enable/disable, and vibration intensity.

## Calibration and disconnection

The deadzone can be adjusted from 0.05 to 0.75. Axis 0 is used for horizontal movement, and D-pad left/right are fallbacks. When a controller disconnects, the input set is cleared and a notification is shown. The browser may require an initial button press before exposing a controller.

## Vibration

Vibration is disabled by default. It is only enabled when the browser and controller expose `vibrationActuator` or a compatible vibration API. Vibration failures are logged and never affect gameplay.
