import type {Library} from '../domain/session/model.ts'
export interface LibraryPort {
 load():Promise<Library>
 commit(before:Library,after:Library):Promise<void>
}
