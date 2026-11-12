import { statusMap } from '../constants';
import type { Status } from '../types';

export const StatusBadge = ({ s }: { s: Status }) => <span className={`status-badge status-${s}`}>{statusMap[s] || s}</span>;
