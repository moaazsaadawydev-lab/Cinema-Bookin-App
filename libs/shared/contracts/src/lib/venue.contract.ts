export enum SeatType {
  STANDARD = 'STANDARD',
  VIP = 'VIP',
  ACCESSIBLE = 'ACCESSIBLE',
}

export interface SeatDto {
  id: string;
  rowLabel: string;
  seatNumber: number;
  seatCode: string;
  type: SeatType;
}

export interface HallDto {
  id: string;
  cinemaId: string;
  name: string;
  totalRows: number;
  totalColumns: number;
}

export interface CinemaDto {
  id: string;
  name: string;
  city: string;
  address: string;
}
