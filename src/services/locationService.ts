import * as Location from 'expo-location';

export type LocationResult =
  | { ok: true; latitude: number; longitude: number }
  | { ok: false; error: string };

export async function getCurrentCoordinates(): Promise<LocationResult> {
  try {
    const position = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });

    return {
      ok: true,
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
    };
  } catch {
    return {
      ok: false,
      error: 'Unable to read GPS coordinates. Please enable location services and try again.',
    };
  }
}

export async function getLocationPermissionStatus(): Promise<Location.PermissionResponse> {
  return Location.getForegroundPermissionsAsync();
}

export async function requestLocationPermission(): Promise<Location.PermissionResponse> {
  return Location.requestForegroundPermissionsAsync();
}
