import { useContext } from 'react';
import { AuthContext } from '../context/authContextInstance.js';

export function useAuth() {
  return useContext(AuthContext);
}
