# ANGER Controller Testing

## Automated checks

- Run `npm run build`.
- Confirm TypeScript compilation and Vite production bundling succeed.
- Check browser console for gamepad, storage, or Phaser errors.

## Device checklist

| Test | PlayStation | Xbox | Generic |
| --- | --- | --- | --- |
| USB connection | Not hardware-tested | Not hardware-tested | Not hardware-tested |
| Bluetooth connection | Not hardware-tested | Not hardware-tested | Not hardware-tested |
| Left-stick movement | Pending hardware test | Pending hardware test | Pending hardware test |
| D-pad movement | Pending hardware test | Pending hardware test | Pending hardware test |
| Attack, heavy attack, dodge | Pending hardware test | Pending hardware test | Pending hardware test |
| Upper/middle guard | Pending hardware test | Pending hardware test | Pending hardware test |
| Pause and menu navigation | Pending hardware test | Pending hardware test | Pending hardware test |
| Remapping | Pending hardware test | Pending hardware test | Pending hardware test |
| Disconnection/reconnection | Pending hardware test | Pending hardware test | Pending hardware test |

No physical controller compatibility or vibration claim is made until hardware testing is performed.

## Browser checklist

- Chrome with a secure origin or localhost.
- Edge with a secure origin or localhost.
- Safari, where the browser exposes Gamepad API support.
- Controller discovery after pressing a physical button.
- Tab blur and visibility change clear active input.
- Controller settings persist after refresh.

## Gameplay regression

- Story movement and facing.
- Light, heavy, dodge, upper guard, and middle guard.
- Boss phases and attack patterns.
- Pause, resume, restart, victory, defeat, and return to menu.
- Keyboard and touch controls remain functional.
