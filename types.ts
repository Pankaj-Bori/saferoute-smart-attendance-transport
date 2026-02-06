
export enum StudentStatus {
    PRESENT = 'Present',
    ABSENT = 'Absent',
    LATE = 'Late',
    ON_BUS = 'On Bus'
}

export interface Student {
    id: string;
    name: string;
    grade: string;
    status: StudentStatus;
    checkInTime?: string;
    busRouteId: string;
    parentPhone: string;
    parentEmail?: string;
    photoUrl?: string;
}

export enum BusStatus {
    MOVING = 'Moving',
    STOPPED = 'Stopped',
    DELAYED = 'Delayed',
    OFFLINE = 'Offline'
}

export interface BusData {
    id: string;
    driverName: string;
    driverContact: string;
    route: string;
    status: BusStatus;
    speed: number; // km/h
    passengers: number;
    capacity: number;
    coordinates: { x: number; y: number }; // x,y (0-100) mapped to LatLng
    routeCoordinates: { x: number; y: number }[]; // Array of waypoints for the planned route
    fuelLevel: number; // percentage
    nextStop: string;
    eta: string;
}

export interface Log {
    id: string;
    timestamp: string;
    message: string;
    type: 'info' | 'warning' | 'error';
}