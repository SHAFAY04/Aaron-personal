import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Between, In, LessThanOrEqual, Repository } from 'typeorm';
import { MediaModel, MediaStatusEnum, MediaTypeEnum } from './entities/media.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { CreateUploadDto } from './dtos/media.request.dto';
import {
  checkFileExists,
  deleteFile,
  deleteMultipleFiles,
  getPresignedUrl,
  getTemporaryCredentials,
  uploadBufferToS3,
} from 'src/helpers/S3.helper';
import {
  MapToCreateUploadResponse,
  MapToMediaResponse,
} from 'src/helpers/mapping.helper';
import { v4 as uuidv4 } from 'uuid';
@Injectable()
export class MediaService {
  constructor(
    @InjectRepository(MediaModel)
    private readonly mediaRepository: Repository<MediaModel>,
  ) { }

  async createUpload(payload: CreateUploadDto) {
    payload.userId = 1;
    const { fileName, mediaType, meta, userId, isPublic } = payload;


    let pathPrefix=isPublic?`public`:`private`
    //cant add userId since its optional in the payload
    const filePath = `${pathPrefix}/uploads/${userId}/${uuidv4()}-${fileName}`;

    try {
      const query = this.mediaRepository.create({
        filePath: filePath,
        mediaType: mediaType,
        meta,
        mediaStatus: MediaStatusEnum.pending,
        userId,
      });

      const result = await this.mediaRepository.save(query);

      const creds = await getTemporaryCredentials(result.id, filePath);

      return MapToCreateUploadResponse(creds);
    } catch (error) {
      throw new InternalServerErrorException(error);
    }
  }

  //client just sends the media id we send a ping to aws to check if its created if it is we set the status to active
  /**
   * Creates a Media row and uploads bytes directly to S3 (backend-only path).
   * See uploadBufferToS3 in S3.helper (not the STS temp-creds flow).
   */
  async createBackendPdfUpload(
    buffer: Buffer,
    fileName: string,
    propertyAddress: string,
    reportVersion: number,
    userId: number = 1,
  ): Promise<MediaModel> {
    const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_') || 'report.pdf';
    const now = new Date();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const yy = String(now.getFullYear()).slice(-2);
    const datePart = `${mm}${dd}${yy}`;
    const trimmedAddress = propertyAddress.replace(/[\r\n"\\]/g, '').trim();
    // `/` and `\` in an address would split the S3 logical key; keep spaces for readability.
    const keySafeAddress = trimmedAddress.replace(/[/\\]/g, '_');

    const filePath = `client-reports/${userId}/LW ${datePart} - ${keySafeAddress}-V${reportVersion}-${safeName}`;

    const meta = {
      name: safeName,
      extension: 'pdf',
      mime_type: 'application/pdf',
      size: buffer.length,
    };
    const query = this.mediaRepository.create({
      filePath,
      mediaType: MediaTypeEnum.pdf,
      meta,
      mediaStatus: MediaStatusEnum.pending,
      userId,
    });
    const saved = await this.mediaRepository.save(query);
    await uploadBufferToS3(
      filePath,
      buffer,
      'application/pdf',
    );
    await checkFileExists(filePath);
    saved.mediaStatus = MediaStatusEnum.active;
    return await this.mediaRepository.save(saved);
  }

  async uploadFinal(id: number) {
    const media = await this.mediaRepository.findOne({ where: { id } });

    if (!media) {
      throw new NotFoundException('Media record not found!');
    }

    // Use helper instead of inline S3 logic
    await checkFileExists(media.filePath);
    media.mediaStatus = MediaStatusEnum.active;
    return await this.mediaRepository.save(media);
  }

  async getMediaById(id: number) {
    try {
      const media = await this.mediaRepository.findOne({ where: { id } });

      if (!media) {
        throw new BadRequestException('Media record not found');
      }

      return await MapToMediaResponse(media);
    } catch (error) {
      if (error instanceof BadRequestException) throw error;

      throw new InternalServerErrorException(error.message);
    }
  }

  async markForDeletionById(id: number) {
    try {
      const media = await this.mediaRepository.findOne({
        where: { id, mediaStatus: MediaStatusEnum.active },
      });

      if (!media) {
        throw new BadRequestException('Media record not found');
      }

      media.mediaStatus = MediaStatusEnum.markedForDeletion;
      await this.mediaRepository.save(media);
    } catch (error) {
      if (error instanceof BadRequestException) throw error;

      throw new InternalServerErrorException(error.message);
    }
  }

  //this method will be utilized by the delete-media-queue of bullMQ
  async deleteFinal() {

    const now = new Date();
    const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    let markedForDeletionMedia = await this.mediaRepository.find({
      where: { id:66,mediaStatus: MediaStatusEnum.markedForDeletion,updatedAt: LessThanOrEqual(twentyFourHoursAgo)},
    });
    console.log(markedForDeletionMedia)

    if (!markedForDeletionMedia || markedForDeletionMedia.length === 0) {
      throw new NotFoundException('No Media currently marked for deletion!');
    }

    let response = await deleteMultipleFiles(markedForDeletionMedia);

    if (!response) {
      throw new InternalServerErrorException('Failed to delete files from S3');
    }
    else {
      await this.mediaRepository.update({
        id: In(markedForDeletionMedia.map((media) => media.id))
      }, { mediaStatus: MediaStatusEnum.deleted })

      return true
    }
  }
}
