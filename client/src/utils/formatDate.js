import { format } from 'date-fns';

export const formatDate = (value) => format(new Date(value), 'dd/MM/yyyy');
export const formatShortDate = (value) => format(new Date(value), 'dd/MM');
export const formatDateTime = (value) => format(new Date(value), 'dd/MM/yyyy HH:mm');
