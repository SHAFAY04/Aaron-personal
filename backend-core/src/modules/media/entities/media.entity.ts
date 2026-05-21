import { UserModel } from "src/modules/auth/entities/user.entity";
import { BaseModel } from "src/modules/base/base.entity";
import { Column, Entity, JoinColumn, ManyToOne } from "typeorm";

export enum MediaStatusEnum {
    pending = 10,
    uploading = 20,
    thumbnail_processing = 30,
    ready = 50,
    processing = 60,
    active = 70,
    failed = 100,
    markedForDeletion=150,
    deleted = 200,
}
export enum MediaTypeEnum {
    other = 0,
    image = 10,
    profile_pic = 20,
    video = 30,
    audio = 40,
    document = 50,
    txt = 51,
    pdf = 52,
    word = 53,
    archive = 100
}

export class MediaMeta {
    name: string
    extension: string
    mime_type: string
    size: number
}

@Entity()
export class MediaModel extends BaseModel {

    @Column({ name: 'file_path', nullable: false })
    filePath: string;

    @Column({ name: 'file_path_url', nullable: true })
    filePathUrl:string

    @Column({ name: 'thumbnail_file_path' , nullable:true})
    thumbnailFilePath:string

    @Column({ name: 'thumbnail_file_path_url' , nullable:true})
    thumbnailFilePathUrl:string

    @Column({ name: 'media_status', nullable: false, type:'enum', enum: MediaStatusEnum})
    mediaStatus: MediaStatusEnum;
    
    @Column({ name: 'media_type', nullable: false, type:'enum', enum: MediaTypeEnum, default: MediaTypeEnum.other})
    mediaType: MediaTypeEnum;

    @Column({ type: "jsonb", nullable: true })
    meta: MediaMeta;

    @Column({
        name: 'user_id',
        nullable: false,
    })
    userId: number;

    @ManyToOne(() => UserModel, (user) => user.userMedia)
    @JoinColumn({ name: 'user_id', referencedColumnName: 'id' })
    user: UserModel;
}