export type UserRole = 'ADMIN' | 'STAFF'

export interface UserProfile {
  uid: string
  email: string
  displayName: string
  role: UserRole
}
