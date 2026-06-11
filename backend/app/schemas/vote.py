from pydantic import BaseModel


class VoteBase(BaseModel):
    vote_type: int  # 1 or -1


class VoteCreate(VoteBase):
    pass
