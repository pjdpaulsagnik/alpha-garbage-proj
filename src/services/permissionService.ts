import { Camera } from 'expo-camera';
import {
  getLocationPermissionStatus,
  requestLocationPermission as requestLocation,
} from '@/services/locationService';

export type PermissionKind = 'camera' | 'location';

export type PermissionStatus = {
  camera: boolean;
  location: boolean;
};

export async function getPermissionStatus(): Promise<PermissionStatus> {
  const [camera, location] = await Promise.all([
    Camera.getCameraPermissionsAsync(),
    getLocationPermissionStatus(),
  ]);

  return {
    camera: camera.granted,
    location: location.granted,
  };
}

export async function requestCameraPermission(): Promise<boolean> {
  const result = await Camera.requestCameraPermissionsAsync();
  return result.granted;
}

export async function requestLocationPermission(): Promise<boolean> {
  const result = await requestLocation();
  return result.granted;
}

export async function requestReportPermissions(): Promise<PermissionStatus> {
  const [camera, location] = await Promise.all([
    requestCameraPermission(),
    requestLocationPermission(),
  ]);

  return { camera, location };
}

export function getPermissionMessage(kind: PermissionKind): string {
  if (kind === 'camera') {
    return 'Camera access is required to photograph garbage dumping spots. No gallery uploads are used.';
  }

  return 'Location access is required to pin the exact dumping coordinates for municipal cleanup teams.';
}
