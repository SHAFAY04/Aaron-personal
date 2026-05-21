import string
from fastapi import HTTPException, UploadFile
import io
import requests
from mistralai.client import Mistral
from core.config import settings


class OcrManager:
    
    def __init__(self) -> None:
        self.mistral=Mistral(api_key=settings.MISTRAL_API_KEY)
        
    async def perform_ocr(_self,preSignedUrl:str):
        
        print(f"document ocr process starts here!")
        
        
        ocr_response =_self.mistral.ocr.process(
            model="mistral-ocr-latest",
            document={
                "type": "document_url",
                "document_url": preSignedUrl
            },
        )
        
        print(f"ocr_reponse: {ocr_response}")
        
        return ocr_response

