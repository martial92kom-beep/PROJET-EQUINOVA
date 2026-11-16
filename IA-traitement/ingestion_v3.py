import os
from dotenv import load_dotenv
from langchain_community.document_loaders import DirectoryLoader, TextLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_openai import OpenAIEmbeddings
from langchain_community.vectorstores import Chroma

# charger la clé API
load_dotenv()

DATA_PATH = "./data"
DB_PATH = "./chroma_db_v3"


def run_ingestion():
    print("1. Chargement des documents de l'uOttawa...")
    loader = DirectoryLoader(DATA_PATH, glob="**/*.txt", loader_cls=TextLoader, loader_kwargs={'encoding': 'utf-8'})
    documents = loader.load()

    # métadonnées pour tracabilité
    for doc in documents:
        doc.metadata["source_type"] = "uottawa_officiel"

    print(f"2. Découpage de {len(documents)} documents...")

    text_splitter = RecursiveCharacterTextSplitter(
        chunk_size=600,
        chunk_overlap=80
    )
    chunks = text_splitter.split_documents(documents)
    print(f"   -> {len(chunks)} morceaux (chunks) créés.")

    print("3. Vectorisation avec OpenAI et sauvegarde dans ChromaDB...")
    embeddings = OpenAIEmbeddings(model="text-embedding-3-small")

    # création de la base de données
    Chroma.from_documents(
        documents=chunks,
        embedding=embeddings,
        persist_directory=DB_PATH
    )
    print("✅ Ingestion V3 terminée avec succès !")


if __name__ == "__main__":
    run_ingestion()